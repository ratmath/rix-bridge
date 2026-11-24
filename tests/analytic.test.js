import { describe, expect, test } from "bun:test";
import { Context, PluginCatalog, createDefaultRegistry, createDefaultSystemContext, formatValue, parseAndEvaluate } from "@ratmath/rix";
import { registerRatmathBridge } from "../index.js";

function runtime() {
    const catalog = registerRatmathBridge(new PluginCatalog());
    return {
        context: new Context(),
        registry: createDefaultRegistry(),
        systemContext: createDefaultSystemContext({ pluginCatalog: catalog }),
    };
}

const LOAD = '.Plugin.Load("ratmath-analytic");';

function session() {
    const options = runtime();
    parseAndEvaluate(LOAD, options);
    return (code) => formatValue(parseAndEvaluate(code, options));
}

describe("ratmath-analytic bridge", () => {
    test("formulas give exact or certified values", () => {
        const rix = session();
        expect(rix('F := .analytic.Fn("2x^2 - 1"); [F(1/2), .analytic.Value(F, 3)]')).toBe("[-1/2, 17]");
        expect(rix('.analytic.Range(F, 0:1)')).toBe("-1:1");
        expect(rix('.analytic.Integral(F, 0, 1)')).toBe("-1/3");
        expect(rix('.analytic.Formula(.analytic.Derivative(F))')).toBe('2*(2*x)');
    });

    test("elementary functions return certified enclosures", () => {
        const rix = session();
        expect(rix('s := .analytic.Value(.analytic.Fn("sin(x)"), 1, {= digits=10 }); [s ? :RationalInterval, 841/1000 < s, s < 842/1000]')).toBe("[1, 1, 1]");
    });

    test("parameters are passed in the second argument", () => {
        const rix = session();
        expect(rix('.analytic.Value(.analytic.Fn("a x + b", {= a=2, b=1/2 }), 3)')).toBe("6..1/2");
    });

    test("zeros and extrema come back as records", () => {
        const rix = session();
        expect(rix('z := .analytic.Zeros(.analytic.Fn("x^2 - 2"), 0:2); [.Len(z), z[1][:unique], 141/100 < z[1][:at], z[1][:at] < 142/100]')).toBe("[1, 1, 1, 1]");
        expect(rix('e := .analytic.Extrema(.analytic.Fn("x^3 - 3x"), -2:2); [e[1][:kind], e[1][:at], e[2][:value]]')).toBe("[max, -1, -2]");
    });

    test("a RiX piecewise function translates to an analytic one", () => {
        const rix = session();
        expect(rix('Saw := {?: /x; n/ n:x:!n+1 ? x - n }; S := .analytic.Fn(Saw); [S(7/2), .analytic.Integral(S, 0, 3), .analytic.Range(S, 0:3)]'))
            .toBe("[1/2, 1..1/2, 0:1]");
        expect(rix('Ramp := {?: /x/ _:x:!0 ? 0; 0:x:!1 ? x; 1 }; R := .analytic.Fn(Ramp); b := .analytic.Breaks(R, -1:2); [.Len(b), b[1][:at], b[1][:kind], b[2][:kind]]'))
            .toBe("[2, 0, continuous, continuous]");
    });

    test("untranslatable piecewise functions say why", () => {
        const rix = session();
        expect(() => rix('P := {?: /x; n::Natural/ n:x:!n+1 ? x - n }; .analytic.Fn(P)')).toThrow("no translation");
        expect(() => rix('.analytic.Value(3, 1)')).toThrow("made with .analytic.Fn");
    });
});
