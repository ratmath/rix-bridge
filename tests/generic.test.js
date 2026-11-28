import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { Integer, Rational, RationalInterval } from "@ratmath/core";
import { bridgePlugins, LibraryBridge } from "../index.js";
import { LIBRARIES } from "../scripts/libraries.js";
import { session } from "./session.js";

const pascal = (name) => name[0].toUpperCase() + name.slice(1);
const manifestOf = (name) => JSON.parse(readFileSync(new URL(`../src/manifest/${name}.json`, import.meta.url), "utf8"));

describe("every export has a RiX name", () => {
    const rix = session();
    for (const entry of LIBRARIES) {
        test(`${entry.name}: .${entry.mount}`, async () => {
            const library = await import(entry.module ?? `ratmath/${entry.name}`);
            const manifest = manifestOf(entry.name);
            const offered = new Set(rix.raw(`.${entry.mount}.Help()`).values.map((v) => v.value.toUpperCase()));
            const declared = new Set([...Object.keys(manifest.functions), ...Object.keys(manifest.classes), ...Object.keys(manifest.consts)]);
            const missing = [];
            const undeclared = [];
            for (const name of Object.keys(library)) {
                if (name.startsWith("_") || name === "default") continue;
                const names = [name, `${name}Class`, `${name}Value`].map((n) => n.toUpperCase());
                if (!names.some((n) => offered.has(n))) missing.push(name);
                if (!declared.has(name)) undeclared.push(name);
            }
            expect(missing).toEqual([]);
            // An export with no type declaration still works, but its arguments are passed by guesswork.
            expect(undeclared).toEqual([]);
            for (const alias of entry.aliases) {
                expect(rix.raw(`.${alias}.Help()`).values.length).toBe(offered.size);
            }
        });
    }

    test("the plugin headers list what the plugins offer", () => {
        for (const plugin of bridgePlugins) {
            const header = readFileSync(plugin.file, "utf8").match(/exports: \[(.*)\]/)[1].split(", ");
            const mount = LIBRARIES.find((entry) => entry.name === plugin.library).mount;
            const offered = rix.raw(`.${mount}.Help()`).values.map((v) => v.value);
            expect(header.map((n) => n.toUpperCase()).sort()).toEqual(offered.map((n) => n.toUpperCase()).sort());
        }
    });
});

describe("arguments follow the declared types", () => {
    const calls = [];
    const library = {
        count: (n) => { calls.push(n); return n; },
        whole: (n) => { calls.push(n); return n; },
        amount: (q) => { calls.push(q); return q; },
        options: (o) => { calls.push(o); return o.digits; },
        span: (pair) => { calls.push(pair); return pair; },
    };
    const manifest = {
        functions: {
            count: { p: [0], r: 0 },
            whole: { p: [1], r: 1 },
            amount: { p: [2], r: 2 },
            options: { p: [3], r: 0 },
            span: { p: [4], r: 4 },
        },
        classes: {}, consts: {}, types: {},
        shapes: [{ n: 1 }, { n: 1, b: 1, s: 1 }, { n: 1, b: 1, s: 1, q: 1 }, { o: { digits: 0, exact: 5 } }, { t: [6, 6] }, { z: 1 }, { q: 1 }],
    };
    const bridge = new LibraryBridge({ name: "test", library, manifest });
    const { helpers } = bridge.helpers();
    const run = (name, ...args) => helpers.get(name.toUpperCase()).run(args, {});
    const last = () => calls[calls.length - 1];

    test("a whole number becomes a number, a BigInt or a Rational as declared", () => {
        run("Count", new Integer(5n));
        expect(last()).toBe(5);
        run("Whole", new Integer(5n));
        expect(last()).toBe(5);
        run("Whole", new Integer(2n ** 80n));
        expect(last()).toBe(2n ** 80n);
        run("Amount", new Integer(5n));
        expect(last()).toBeInstanceOf(Rational);
        expect(() => run("Count", new Integer(2n ** 80n))).toThrow("too large");
    });

    test("a fraction stays exact where the library takes one, and is rounded only for a plain number", () => {
        run("Amount", new Rational(1n, 3n));
        expect(last()).toBeInstanceOf(Rational);
        run("Count", new Rational(1n, 4n));
        expect(last()).toBe(0.25);
    });

    test("option maps match field names without regard to case; _ is false for a yes/no field", () => {
        const map = { type: "map", entries: new Map([["DIGITS", new Integer(12n)], ["exact", null]]) };
        expect(run("Options", map).value).toBe(12n);
        expect(last()).toEqual({ digits: 12, exact: undefined });
    });

    test("an interval becomes a pair where the library takes a pair", () => {
        run("Span", new RationalInterval(new Rational(0n, 1n), new Rational(1n, 2n)));
        expect(last().map(String)).toEqual(["0", "1/2"]);
    });

    test("an interval whose ends agree comes back as a number", () => {
        const point = bridge.toRix(new RationalInterval(new Rational(1n, 2n), new Rational(1n, 2n)));
        expect(point).toBeInstanceOf(Rational);
    });
});

describe("objects, records and callbacks", () => {
    const rix = session();

    test("an object keeps its methods through assignment", () => {
        rix("G := .discrete.Graph(\"a-b b-c\"); H := G");
        expect(rix("H.Help()")).toContain("Neighbors");
        expect(rix("H[:type]")).toBe("Graph");
    });

    test("a record's fields read as R[:field] and as R.Field()", () => {
        expect(rix("E := .numtheory.Egcd(12, 18); [E[:g], E.G(), E.X()]")).toBe("[6, 6, -1]");
    });

    test("a RiX function is a callback, with exact arguments", () => {
        expect(rix(".shelfStats.Dice(2).Prob(p -> p[1] == p[2])")).toBe("1/6");
    });

    test("doubles come back as text, and go back in as the same double", () => {
        expect(rix(".shelfStats.Fast().Mean([1, 2, 4])")).toBe("2.3333333333333335");
        expect(rix(".shelfStats.Fast().Mean([.shelfStats.Fast().Mean([1, 2, 4]), 1])")).toBe("1.6666666666666667");
    });

    test("a hand-tuned call keeps the library's own function as NameRaw", () => {
        expect(rix(".matrix.Solve([[2, 0], [0, 4]], [2, 4])")).toBe("[1, 1]");
        expect(rix(".matrix.SolveRaw([[2, 0], [0, 4]], [2, 4])[:status]")).toBe("unique");
    });

    test("Help gives the signature and the first line of the documentation", () => {
        expect(rix(".discrete.Help(\"stirling1\")")).toBe(
            "Stirling1(n: Whole, k: Whole, options?: { signed?: boolean | undefined; } | undefined): bigint\n" +
            "Stirling numbers of the first kind: permutations of n with k cycles (signed on request).");
    });

    test("errors name the call", () => {
        expect(() => rix(".discrete.Binomial(\"x\", 2)")).toThrow("discrete.Binomial:");
    });

    test("an asynchronous call says so", () => {
        expect(() => rix(".graphics.EncodePNG([[0]], 1, 1)")).toThrow(/asynchronous|graphics\.EncodePNG/);
    });
});
