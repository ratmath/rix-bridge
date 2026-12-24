/**
 * Shared pieces for the hand-tuned calls: option maps, a value tag that RiX
 * prints with .Type, and a way to carry a library object on a RiX value.
 */

import { fromRix, rixString } from "./convert.js";

/** Do not drop a denominator or integer precision when adapting arguments. */
export function whole(value, who) {
    const q = fromRix(value);
    if (typeof q?.numerator !== "bigint" || q.denominator !== 1n) throw new Error(`${who} expects a whole number`);
    return q.numerator;
}

export function safeNumber(n, who) {
    const x = Number(n);
    if (!Number.isSafeInteger(x)) throw new RangeError(`${who} needs a safe integer`);
    return x;
}

/** A RiX map {= digits=10 } as a library's camelCase options, whole numbers as JS numbers. */
export function options(value, names = []) {
    if (!value || value.type !== "map") return {};
    const out = {};
    for (const [key, entry] of value.entries) {
        const name = names.find((n) => n.toLowerCase() === String(key).toLowerCase()) ?? key;
        const v = fromRix(entry);
        out[name] = v && typeof v === "object" && "numerator" in v && v.denominator === 1n ? safeNumber(v.numerator, name) : v;
    }
    return out;
}

/** Tag a RiX value with a type name, as RiX's own records do. */
export function tagged(value, typeName) {
    if (!(value._ext instanceof Map)) value._ext = new Map();
    value._ext.set("__type", rixString(typeName));
    return value;
}

/** Attach a library object to a RiX value without it showing in output. */
export function carry(value, key, object) {
    Object.defineProperty(value, key, { value: object, enumerable: false });
    return value;
}
