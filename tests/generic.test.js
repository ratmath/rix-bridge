import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { Integer, Rational, RationalInterval } from "@ratmath/core";
import { createRequire } from "node:module";
import { Context, PluginCatalog, createDefaultRegistry, createDefaultSystemContext, formatValue, parseAndEvaluate } from "@ratmath/rix";
import { bridgePlugins, buildLibrary, LibraryBridge, LIBRARIES, metadata, preloadShelf, registerRatmathBridge, shelfLibrariesIn } from "../index.js";
import { LOADERS } from "../src/loaders.js";
import names from "../src/manifest/names.json" with { type: "json" };
import { session } from "./session.js";

const pascal = (name) => name[0].toUpperCase() + name.slice(1);
const require = createRequire(new URL("../src/loaders.js", import.meta.url));
const loadNow = (name) => {
    const { library, manifest, curated } = LOADERS[name].loadNow(require);
    return { library, manifest, curated: curated ? { helpers: curated.HELPERS } : {} };
};
const manifestOf = (name) => JSON.parse(readFileSync(new URL(`../src/manifest/${name}.json`, import.meta.url), "utf8"));

describe("every export has a RiX name", () => {
    const rix = session();
    for (const entry of LIBRARIES) {
        test(`${entry.name}: .shelf.${entry.name}`, async () => {
            const library = await import(entry.module ?? `ratmath/${entry.name}`);
            const manifest = manifestOf(entry.name);
            const offered = new Set(rix.raw(`.shelf.${entry.name}.Help()`).values.map((v) => v.value.toUpperCase()));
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
        });

        test(`${entry.name}: the listed names are the ones the library answers to`, () => {
            const built = buildLibrary({ name: entry.name, ...loadNow(entry.name) });
            expect([...built.names, "Help"].sort()).toEqual([...names[entry.name]].sort());
        });
    }

    test("the plugin header names every library", () => {
        const header = readFileSync(bridgePlugins[0].file, "utf8").match(/exports: \[(.*)\]/)[1].split(", ");
        expect(header).toEqual([...LIBRARIES.map((entry) => entry.name), "Help", "Load", "Loaded"]);
        expect(metadata.exports).toEqual(header);
    });
});

describe("one mount, loaded on first use", () => {
    test("installing the plugin loads no library; a call loads its own", () => {
        const rix = session();
        expect(rix(".shelf.Loaded()")).toBe("[]");
        expect(rix(".shelf.linalg.Help()")).toContain("Det");
        expect(rix(".shelf.Loaded()")).toBe("[]");
        expect(rix(".shelf.linalg.Det([[1, 2], [3, 4]])")).toBe("-2");
        expect(rix(".shelf.Loaded()")).toBe("[linalg]");
        expect(rix(".shelf.Load(\"logic\", \"geo\")")).toBe("[linalg, logic, geo]");
    });

    test("a library can be held in a variable", () => {
        const rix = session();
        expect(rix("L := .shelf.linalg; L.Det([[1, 2], [3, 5]])")).toBe("-1");
    });

    test("a wrong name is refused when the program is read", () => {
        const rix = session();
        expect(() => rix(".shelf.linalg.Determinant([[1]])")).toThrow("Unknown system member 'linalg.");
        expect(() => rix(".shelf.linear.Det([[1]])")).toThrow("Unknown system member 'shelf.");
    });

    test("the plugin can be loaded and used in one program", () => {
        const catalog = new PluginCatalog();
        registerRatmathBridge(catalog);
        const options = { context: new Context(), registry: createDefaultRegistry(), systemContext: createDefaultSystemContext({ pluginCatalog: catalog }) };
        expect(formatValue(parseAndEvaluate('.Plugin.Load("ratmath-shelf"); .shelf.numtheory.Egcd(12, 18)[:g]', options))).toBe("6");
    });

    test("the libraries a source names", () => {
        expect(shelfLibrariesIn("A := .shelf.linalg.Det(M); .shelf.stats.Mean(X) + .linalg.Det(M)")).toEqual(["linalg", "stats"]);
        expect(shelfLibrariesIn('L := .shelf.geo; .shelf.Load("logic")')).toEqual(["geo", "logic"]);
        expect(shelfLibrariesIn("1 + 1")).toEqual([]);
    });

    test("a host can load ahead of use", async () => {
        expect(await preloadShelf(["cayley"])).toContain("cayley");
        await expect(preloadShelf(["nothing"])).rejects.toThrow("The Shelf has no library nothing");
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
        rix("G := .shelf.discrete.Graph(\"a-b b-c\"); H := G");
        expect(rix("H.Help()")).toContain("Neighbors");
        expect(rix("H[:type]")).toBe("Graph");
    });

    test("a record's fields read as R[:field] and as R.Field()", () => {
        expect(rix("E := .shelf.numtheory.Egcd(12, 18); [E[:g], E.G(), E.X()]")).toBe("[6, 6, -1]");
    });

    test("a RiX function is a callback, with exact arguments", () => {
        expect(rix(".shelf.stats.Dice(2).Prob(p -> p[1] == p[2])")).toBe("1/6");
    });

    test("doubles come back as RiX floats, and go back in as the same double", () => {
        expect(rix.raw(".shelf.stats.Fast().Mean([1, 2, 4])").type).toBe("float_ieee754");
        expect(rix("M := .shelf.stats.Fast().Mean([1, 2, 4]); M")).toBe("2.3333333333333335");
        expect(rix(".shelf.stats.Fast().Mean([M, 1])")).toBe("1.6666666666666667");
        expect(rix("M + M")).toBe("4.666666666666667");
        expect(rix(".float.Classify(M)[:class]")).toBe("normal");
    });

    test("a float goes in exactly where the library takes an exact number", () => {
        expect(rix(".shelf.numtheory.Egcd(.float.Float(12), 18)[:g]")).toBe("6");
        expect(rix(".shelf.linalg.Det([[.float.Float(1/2), 0], [0, 4]])")).toBe("2");
    });

    test("an answer the library refines has a float preview, NameQuick", () => {
        expect(rix(".shelf.linalg.Rank([[1, 2], [2, 4]])")).toBe("1");
        expect(rix.raw(".shelf.linalg.DetQuick([[1, 2], [3, 9/2]])").type).toBe("float_ieee754");
        expect(rix(".shelf.linalg.DetQuick([[1, 2], [3, 9/2]])")).toBe("-1.5");
        expect(rix(".shelf.linalg.Help(\"detQuick\")")).toContain("float preview of Det");
    });

    test("a hand-tuned call keeps the library's own function as NameRaw", () => {
        expect(rix(".shelf.linalg.Solve([[2, 0], [0, 4]], [2, 4])")).toBe("[1, 1]");
        expect(rix(".shelf.linalg.SolveRaw([[2, 0], [0, 4]], [2, 4])[:status]")).toBe("unique");
    });

    test("Help gives the signature and the first line of the documentation", () => {
        expect(rix(".shelf.discrete.Help(\"stirling1\")")).toBe(
            "Stirling1(n: Whole, k: Whole, options?: { signed?: boolean | undefined; } | undefined): bigint\n" +
            "Stirling numbers of the first kind: permutations of n with k cycles (signed on request).");
    });

    test("errors name the call", () => {
        expect(() => rix(".shelf.discrete.Binomial(\"x\", 2)")).toThrow("discrete.Binomial:");
    });

    test("an asynchronous call says so", () => {
        expect(() => rix(".shelf.graphics.EncodePNG([[0]], 1, 1)")).toThrow(/asynchronous|graphics\.EncodePNG/);
    });
});

describe("reals known by refinement cross both ways", () => {
    const rix = session();
    rix('.Plugin.Load("oracle"); .Plugin.Load("cauchy"); 1');

    test("an oracle or a Cauchy real goes in as a double where the library takes doubles", () => {
        expect(rix("S := .oracle.NthRoot(2, 2, {= start=2 }); .shelf.stats.Fast().Mean([S, S])")).toBe("1.4142135623730951");
        expect(rix(".shelf.stats.Fast().Mean([.cauchy.Geometric(1, 1/2), 1])")).toBe("1.5");
    });

    test("it is refused where the library needs an exact rational", () => {
        expect(() => rix(".shelf.finance.PresentValue(100, S, 2)")).toThrow("must be an exact rational");
    });

    test("an algebraic number from a library answers RiX's refinement protocol", () => {
        rix("R := .shelf.algebraic.Sqrt(2)");
        expect(rix("R.NumericsCapabilities()[:backend]")).toBe("ratmath-algebraic");
        const interval = rix.raw("R.Refine({= width=1/10^6 })[:interval]");
        expect(interval.high.subtract(interval.low).lessThanOrEqual(new Rational(1n, 1000000n))).toBe(true);
        expect(interval.low.multiply(interval.low).lessThan(new Rational(2n, 1n))).toBe(true);
        // The library's own refine(bits) is still there.
        expect(rix("R.Refine(40).ToString(12)")).toBe("1.414213562373…");
    });

    test("so an oracle can be made from it, and computed with", () => {
        const product = rix.raw("O := .oracle.From(R); .oracle.Refine(O * O, {= width=1/10^6, maxCalls=50 })[:interval]");
        expect(product.low.lessThanOrEqual(new Rational(2n, 1n)) && product.high.greaterThanOrEqual(new Rational(2n, 1n))).toBe(true);
        expect(rix(".shelf.linalg.Eigenvalues([[2, 1], [1, 3]])[1][:value].NumericsCapabilities()[:certified]")).toBe("1");
    });
});
