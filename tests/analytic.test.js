import { describe, expect, test } from "bun:test";
import { session } from "./session.js";

describe("ratmath-analytic bridge", () => {
    test("formulas give exact or certified values", () => {
        const rix = session();
        expect(rix('F := .shelf.analytic.Fn("2x^2 - 1"); [F(1/2), .shelf.analytic.Value(F, 3)]')).toBe("[-1/2, 17]");
        expect(rix('.shelf.analytic.Range(F, 0:1)')).toBe("-1:1");
        expect(rix('.shelf.analytic.Integral(F, 0, 1)')).toBe("-1/3");
        expect(rix('.shelf.analytic.Formula(.shelf.analytic.Derivative(F))')).toBe('4*x');
    });

    test("elementary functions return certified enclosures", () => {
        const rix = session();
        expect(rix('s := .shelf.analytic.Value(.shelf.analytic.Fn("sin(x)"), 1, {= digits=10 }); [s ? :RationalInterval, 841/1000 < s, s < 842/1000]')).toBe("[1, 1, 1]");
    });

    test("parameters are passed in the second argument", () => {
        const rix = session();
        expect(rix('.shelf.analytic.Value(.shelf.analytic.Fn("a x + b", {= a=2, b=1/2 }), 3)')).toBe("6..1/2");
    });

    test("zeros and extrema come back as records", () => {
        const rix = session();
        expect(rix('z := .shelf.analytic.Zeros(.shelf.analytic.Fn("x^2 - 2"), 0:2); [.Len(z), z[1][:unique], 141/100 < z[1][:at], z[1][:at] < 142/100]')).toBe("[1, 1, 1, 1]");
        expect(rix('e := .shelf.analytic.Extrema(.shelf.analytic.Fn("x^3 - 3x"), -2:2); [e[1][:kind], e[1][:at], e[2][:value]]')).toBe("[max, -1, -2]");
    });

    test("a RiX piecewise function translates to an analytic one", () => {
        const rix = session();
        expect(rix('Saw := {?: /x; n/ n:x:!n+1 ? x - n }; S := .shelf.analytic.Fn(Saw); [S(7/2), .shelf.analytic.Integral(S, 0, 3), .shelf.analytic.Range(S, 0:3)]'))
            .toBe("[1/2, 1..1/2, 0:1]");
        expect(rix('Ramp := {?: /x/ _:x:!0 ? 0; 0:x:!1 ? x; 1 }; R := .shelf.analytic.Fn(Ramp); b := .shelf.analytic.Breaks(R, -1:2); [.Len(b), b[1][:at], b[1][:kind], b[2][:kind]]'))
            .toBe("[2, 0, continuous, continuous]");
    });

    test("untranslatable piecewise functions say why", () => {
        const rix = session();
        expect(() => rix('P := {?: /x; n::Natural/ n:x:!n+1 ? x - n }; .shelf.analytic.Fn(P)')).toThrow("no translation");
        expect(() => rix('.shelf.analytic.Value(3, 1)')).toThrow("made with .shelf.analytic.Fn");
    });
});
