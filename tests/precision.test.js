import { test, expect } from "bun:test";
import { Rational } from "@ratmath/core";
import { rationalToDouble } from "../src/reals.js";
import { session } from "./session.js";

test("curated integer arguments retain parity and reject nonintegers", () => {
    const rix = session();
    for (const k of ["1/2", "3/2"]) expect(() => rix(`.shelf.linalg.Power([[4]],${k})`)).toThrow(/whole number/);
    expect(rix(".shelf.linalg.Power([[-1]],9007199254740993)")).toBe("[[-1]]");
    expect(rix(".shelf.algebraic.Pow(-1,9007199254740993)")).toBe("-1");
    for (const fn of ["FromContinuedFraction", "Convergents"])
        expect(() => rix(`.shelf.algebraic.${fn}([1,2/3])`)).toThrow(/whole number/);
    expect(() => rix(".shelf.algebraic.FromContinuedFraction([1],[2/3])")).toThrow(/whole number/);
    expect(rix(".shelf.algebraic.FromContinuedFraction([1,2])")).toBe("1..1/2");
    expect(() => rix(".shelf.algebraic.Root(4,9007199254740993)")).toThrow(/safe integer/);
});

test("a one-element mean preserves the value across the bridge", () => {
    const rix = session();
    rix('.Plugin.Load("oracle"); 1');
    const mean = (x) => Number(rix.raw(`.shelf.stats.Fast().Mean([${x}])`).value);
    expect(mean("((2^1100)+1)/((2^1100)-1)")).toBe(1);
    expect(mean(".oracle.Rational(1/(2^70))")).toBe(2 ** -70);
    expect(mean(".oracle.Rational(-1/(2^70))")).toBe(-(2 ** -70));
    expect(mean(".oracle.Rational(0)")).toBe(0);
    expect(() => mean(".oracle.Add(.oracle.Coarse((2/5):(3/5),1/10),1)")).toThrow(/set of reals/);
    expect(() => mean(".oracle.Reciprocal(0)")).toThrow(/certified enclosure/);
    expect(rationalToDouble(new Rational(1n, 1n << 1022n))).toBe(2 ** -1022);
    expect(rationalToDouble(new Rational(1n, 1n << 1074n))).toBe(Number.MIN_VALUE);
});
