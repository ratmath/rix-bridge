/**
 * What the bridge learns while it runs, kept apart from the libraries so that
 * nothing here loads one: the RiX evaluator of the call in progress, how to
 * make a RiX float, and the algebraic-number support that arrives with the
 * first library that needs it.
 */

import { Integer, Rational } from "@ratmath/core";

export const support = {
    /** { context, evaluate } of the RiX call in progress. */
    runtime: null,
    /** The float plugin's Binary64 call, found when the Shelf is installed. */
    binary64: null,
    /** Set by src/algebraic-support.js: { is, toRix, fromRix }. */
    algebraic: null,
};

/** Every call into the bridge passes through here, so conversions can reach the evaluator. */
export function enter(context, evaluate) {
    if (evaluate) support.runtime = { context, evaluate };
}

const text = (value) => ({ type: "string", value: String(value) });

/**
 * A JavaScript double as a RiX float (the float plugin's IEEE-754 value). A
 * host without the float plugin gets the shortest decimal text instead.
 */
export function floatValue(x) {
    const runtime = support.runtime;
    if (!support.binary64 || !runtime) return text(x);
    return support.binary64([null, text(Object.is(x, -0) ? "-0" : x)], runtime.context, runtime.evaluate);
}

/** The double inside a RiX float, or undefined when the value is not one. */
export function floatNumber(value) {
    return value !== null && typeof value === "object" && typeof value.type === "string"
        && value.type.startsWith("float") && typeof value.value === "number" ? value.value : undefined;
}

/** The exact value of a double, as a Core number. */
export function exactDouble(x) {
    if (!Number.isFinite(x)) throw new Error(`${x} has no exact value`);
    if (Number.isInteger(x)) return new Integer(BigInt(x));
    const view = new DataView(new ArrayBuffer(8));
    view.setFloat64(0, x);
    const bits = view.getBigUint64(0);
    const exponent = Number((bits >> 52n) & 0x7ffn);
    const fraction = bits & 0xfffffffffffffn;
    const mantissa = exponent === 0 ? fraction : fraction | (1n << 52n);
    const shift = (exponent === 0 ? 1 : exponent) - 1075;
    const sign = bits >> 63n ? -1n : 1n;
    return shift >= 0 ? new Integer(sign * mantissa * (1n << BigInt(shift))) : new Rational(sign * mantissa, 1n << BigInt(-shift));
}

