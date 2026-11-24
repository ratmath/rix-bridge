/**
id: ratmath-analytic
description: Certified values, ranges, integrals, zeros and extrema from @ratmath/analytic, for formulas and RiX piecewise functions.
kind: host
mount: analytic
exports: [Fn, Value, Range, Integral, Derivative, Zeros, Extrema, Breaks, Formula]
groups: [Analysis, Certified]
permissions: []
deterministic: true
defaultEnabled: false
**/

import { Integer } from "@ratmath/core";
import { fn as analyticFn, zeros, extrema, PiecewiseFunction } from "@ratmath/analytic";
import { fromRix, intervalArg, rixString, toRix } from "../../src/convert.js";

const EVAL = "RATMATH_ANALYTIC_CALL";
const OPTION_NAMES = ["digits", "maxBits", "tolerance", "maxBoxes", "maxMs", "pieces", "maxDepth", "order"];

/** A RiX options map {= digits=10 } as analytic's camelCase options. */
function options(value) {
    if (!value || value.type !== "map") return {};
    const out = {};
    for (const [key, entry] of value.entries) {
        const name = OPTION_NAMES.find((n) => n.toLowerCase() === String(key).toLowerCase()) ?? key;
        const v = fromRix(entry);
        out[name] = typeof v === "object" && v && "numerator" in v && v.denominator === 1n ? Number(v.numerator) : v;
    }
    return out;
}

/** The JS analytic function behind a handle made by .analytic.Fn. */
function handleOf(value, who) {
    const f = value?.__ratmathAnalytic;
    if (!f) throw new Error(`${who} expects a function made with .analytic.Fn`);
    return f;
}

/** A RiX piecewise literal as analytic piecewise pieces. */
function piecesFromRix(value) {
    const spec = value.__piecewise;
    if (spec.variables.length !== 1) throw new Error(".analytic.Fn takes one-variable piecewise functions");
    if (spec.derivativeOf) throw new Error(".analytic.Fn takes the piecewise literal itself; use .analytic.Derivative on the result");
    for (const info of spec.integers.values()) {
        if (info.typeText || info.neighbor) {
            throw new Error(`.analytic.Fn: analytic solves one untyped integer per region; ${info.name}${info.typeText}${info.neighbor ? ` ${info.neighbor.relation} ${info.neighbor.of}` : ""} has no translation`);
        }
    }
    return {
        variable: spec.variables[0],
        pieces: spec.arms.map((arm) => [arm.isDefault ? `${"_"}:${spec.variables[0]}:${"_"}` : arm.regionText, arm.ruleText]),
    };
}

function makeHandle(f) {
    const value = {
        type: "lambda",
        params: {
            positional: [{ name: f.variable, holeDefault: null }],
            keyword: [], conditionals: [], prep: [], prepStrict: false, metadata: {},
        },
        body: { fn: EVAL, args: [f, { fn: "RETRIEVE", args: [f.variable] }] },
        __closureScopes: [],
        __name: "analytic",
    };
    Object.defineProperty(value, "__ratmathAnalytic", { value: f, enumerable: false });
    if (!(value._ext instanceof Map)) value._ext = new Map();
    value._ext.set("__type", rixString("AnalyticFunction"));
    return value;
}

/** .analytic.Fn("sin(x)/x"), .analytic.Fn("a x^2", {= a=1/2 }), or .analytic.Fn(PiecewiseFromRiX) */
function construct(args) {
    const [source, extra] = args;
    if (source?.__ratmathAnalytic) return source;
    const opts = {};
    if (extra?.type === "map") {
        const params = {};
        for (const [key, entry] of extra.entries) {
            if (key === "variable") opts.variable = fromRix(entry);
            else params[key] = fromRix(entry);
        }
        opts.params = params;
    }
    if (source?.__piecewise) {
        const { variable, pieces } = piecesFromRix(source);
        return makeHandle(new PiecewiseFunction(pieces, { ...opts, variable }));
    }
    if (source?.type !== "string") throw new Error(".analytic.Fn expects formula text such as \"sin(x)/x\" or a piecewise function");
    return makeHandle(analyticFn(source.value, opts));
}

const exactOf = (refinement) => toRix(refinement.exact());

const zeroRecord = (z) => toRix({
    kind: z.kind,
    at: z.at ?? { low: z.lo, high: z.hi },
    ...(z.value !== undefined ? { value: z.value } : {}),
    ...(z.unique !== undefined ? { unique: z.unique } : {}),
    ...(z.multiplicity !== undefined ? { multiplicity: z.multiplicity } : {}),
});

const HELPERS = new Map([
    ["Fn", construct],
    ["Value", ([f, x, o]) => exactOf(handleOf(f, ".analytic.Value").value(fromRix(x), options(o)))],
    ["Range", ([f, i, o]) => exactOf(handleOf(f, ".analytic.Range").range(intervalArg(i, ".analytic.Range"), options(o)))],
    ["Integral", ([f, a, b, o]) => exactOf(handleOf(f, ".analytic.Integral").integral(fromRix(a), fromRix(b), options(o)))],
    ["Derivative", ([f]) => makeHandle(handleOf(f, ".analytic.Derivative").derivative())],
    ["Zeros", ([f, i, o]) => {
        const g = handleOf(f, ".analytic.Zeros");
        const { low, high } = intervalArg(i, ".analytic.Zeros");
        const found = (g instanceof PiecewiseFunction ? g.zeros([low, high], options(o)) : zeros(g, [low, high], options(o))).exact();
        return { type: "sequence", values: found.map(zeroRecord) };
    }],
    ["Extrema", ([f, i, o]) => {
        const g = handleOf(f, ".analytic.Extrema");
        const { low, high } = intervalArg(i, ".analytic.Extrema");
        return { type: "sequence", values: extrema(g, [low, high], options(o)).exact().map(zeroRecord) };
    }],
    ["Breaks", ([f, i, o]) => {
        const g = handleOf(f, ".analytic.Breaks");
        if (!(g instanceof PiecewiseFunction)) throw new Error(".analytic.Breaks expects a piecewise function");
        const found = g.breaks(intervalArg(i, ".analytic.Breaks"), options(o)).exact();
        return toRix(found.map((b) => ({ at: b.at, kind: b.kind, value: b.value, left: b.left, right: b.right })));
    }],
    ["Formula", ([f]) => rixString(String(handleOf(f, ".analytic.Formula")))],
]);

export function createAnalyticBridgeCollection() {
    const entries = new Map();
    const extension = new Map([["immutable", new Integer(1n)]]);
    for (const [name, helper] of HELPERS) {
        entries.set(name, helper);
        extension.set(name.toUpperCase(), {
            type: "method_builtin",
            name,
            impl: (args) => helper(args.slice(1)),
        });
    }
    return { type: "map", entries, _ext: extension };
}

export function install({ systemContext, registry, metadata = {}, options: pluginOptions = {} }) {
    registry.register(EVAL, (args, context, evaluate) => {
        const f = args[0];
        const x = evaluate(args[1]);
        return exactOf(f.value(fromRix(x), {}));
    }, { lazy: true, pure: true, doc: "Certified value of an @ratmath/analytic function handle" });
    const collection = createAnalyticBridgeCollection();
    systemContext.registerHostValue(pluginOptions.as || metadata.mount || "analytic", collection, {
        doc: metadata.description || "Certified analysis from @ratmath/analytic",
        groups: metadata.groups || ["Analysis", "Certified"],
        pluginId: metadata.id || "ratmath-analytic",
    });
    return collection;
}
