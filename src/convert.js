/**
 * Values across the RiX boundary.
 *
 * RiX and the ratmath libraries share @ratmath/core, so exact numbers cross
 * unchanged when one Core instance is installed. The helpers below still go
 * through numerator and denominator, so a second Core copy (an older RiX next
 * to a newer library) gives correct values instead of failed instanceof
 * checks.
 */

import { Integer, Rational, RationalInterval } from "@ratmath/core";
import { exactDouble, floatNumber, floatValue } from "./support.js";

const isBig = (v) => typeof v === "bigint";
const ratLike = (v) => v && typeof v === "object" && isBig(v.numerator) && isBig(v.denominator);
const intLike = (v) => v && typeof v === "object" && isBig(v.value) && v.constructor?.name === "Integer";
const intervalLike = (v) => v && typeof v === "object" && "low" in v && "high" in v && !ratLike(v);

export const rixString = (value) => ({ type: "string", value: String(value) });
export const rixSequence = (values) => ({ type: "sequence", values });
// Keys keep the library's own spelling (camelCase), as records from the generic bridge do.
export const rixMap = (entries) => ({ type: "map", entries: new Map(entries.map(([k, v]) => [String(k), v])) });

/** An exact number in this package's Core: Integer for whole numbers. */
export function exact(value) {
    if (value instanceof Integer) return value;
    if (isBig(value)) return new Integer(value);
    if (intLike(value)) return new Integer(value.value);
    if (ratLike(value)) {
        return value.denominator === 1n ? new Integer(value.numerator) : new Rational(value.numerator, value.denominator);
    }
    if (typeof value === "number" && Number.isSafeInteger(value)) return new Integer(BigInt(value));
    return null;
}

/** A library result as a RiX value. */
export function toRix(value) {
    if (value === null || value === undefined) return null;
    if (typeof value === "boolean") return value ? new Integer(1n) : null;
    if (typeof value === "string") return rixString(value);
    const number = exact(value);
    if (number) return number;
    if (typeof value === "number") return floatValue(value);
    if (intervalLike(value)) {
        const low = exact(value.low);
        const high = exact(value.high);
        if (!low || !high) throw new Error("Interval endpoints must be exact");
        const a = low instanceof Integer ? low.toRational?.() ?? new Rational(low.value, 1n) : low;
        const b = high instanceof Integer ? high.toRational?.() ?? new Rational(high.value, 1n) : high;
        if (a.equals(b)) return low;
        return new RationalInterval(a, b);
    }
    if (Array.isArray(value)) return rixSequence(value.map(toRix));
    if (typeof value === "object") return rixMap(Object.entries(value).map(([k, v]) => [k, toRix(v)]));
    return rixString(value);
}

/** A RiX argument as a library input: exact numbers as Core values, intervals as {low, high}. */
export function fromRix(value) {
    if (value === null || value === undefined) return null;
    if (value?.type === "string") return value.value;
    // A RiX float is passed as the exact value of its double.
    const double = floatNumber(value);
    const number = double !== undefined ? exactDouble(double) : exact(value);
    if (number) return number instanceof Integer ? new Rational(number.value, 1n) : number;
    if (intervalLike(value)) return { low: fromRix(value.low), high: fromRix(value.high) };
    if (value?.type === "map" && value.entries instanceof Map) {
        return Object.fromEntries([...value.entries].map(([k, v]) => [k, fromRix(v)]));
    }
    if (Array.isArray(value?.values)) return value.values.map(fromRix);
    return value;
}

/** A RiX interval argument as [low, high] Core Rationals. */
export function intervalArg(value, who) {
    const v = fromRix(value);
    if (v && typeof v === "object" && "low" in v) return v;
    if (ratLike(v)) return { low: v, high: v };
    throw new Error(`${who} expects an interval such as 0:1`);
}
