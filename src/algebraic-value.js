/**
 * Algebraic numbers across the RiX boundary.
 *
 * A rational algebraic number comes back as a plain exact RiX number. Any
 * other comes back as a record that prints its exact form and an enclosure:
 *
 *   {= text="√2", poly=[-2, 0, 1], at=181/128:1449/1024 }
 *   {= text="i", poly=[1, 0, 1], re=..., im=... }
 *
 * `poly` is the minimal polynomial, constant term first. The record also
 * carries the library's own number (not printed), so it can be passed back
 * to .shelf.algebraic and .shelf.linalg helpers and stay exact.
 */

import * as A from "ratmath/algebraic";
import { exact, fromRix, toRix } from "./convert.js";
import { Rational } from "@ratmath/core";
import { carry, tagged } from "./host.js";
import { LibraryBridge } from "./library.js";
import { support } from "./support.js";
import { addRealMethods } from "./reals.js";
import manifest from "./manifest/algebraic.json" with { type: "json" };

const KEY = "__ratmathAlgebraic";
const ENCLOSURE_BITS = 24;

// Algebraic numbers come out of several libraries. Wherever one appears, its record gets the
// number's own methods (ToString, Conjugates, ...) and carries the number, so it survives
// assignment and stays exact. A real one also answers RiX's refinement protocol, so RiX's own
// real types (.oracle.From, .numerics, ...) accept it.
const methods = new LibraryBridge({ name: "algebraic", library: {}, manifest });
function decorate(record, number) {
    const [typeName, info] = methods.typeInfo(number);
    for (const [key, method] of methods.inherited(number, typeName, info)) if (!record._ext.has(key)) record._ext.set(key, method);
    record._ext.set("__host", { type: "host_object", object: number });
    record._ext.set("HELP", { type: "method_builtin", name: "Help", impl: (args) => methods.memberHelp(typeName, info, record._ext, args[1]) });
    if (A.isReal(number)) {
        addRealMethods(record._ext, {
            backend: "ratmath-algebraic",
            representation: "minimalPolynomialWithIsolatingInterval",
            enclose: (bits) => number.interval(bits + 1).map((q) => new Rational(q.numerator ?? q[0], q.denominator ?? q[1])),
        });
    }
}

const pairOf = (q) => [q.numerator, q.denominator];

/** A library algebraic number (AlgebraicReal or ComplexAlgebraic) as a RiX value. */
export function algebraicToRix(a) {
    if (A.isReal(a)) {
        const r = a.rational;
        if (r) return exact({ numerator: r[0], denominator: r[1] });
    }
    const fields = { text: A.format(a), poly: a.poly };
    if (A.isReal(a)) {
        fields.at = { low: a.interval(ENCLOSURE_BITS)[0], high: a.interval(ENCLOSURE_BITS)[1] };
    } else {
        const box = a.box(ENCLOSURE_BITS);
        fields.re = { low: box.re[0], high: box.re[1] };
        fields.im = { low: box.im[0], high: box.im[1] };
    }
    const value = toRix(fields);
    carry(value, KEY, a);
    tagged(value, "AlgebraicNumber");
    decorate(value, a);
    return value;
}

/** A RiX value as a library algebraic number: a carried one, or an exact rational. */
export function algebraicFromRix(value, who) {
    if (value?.[KEY]) return value[KEY];
    // RiX copies records on assignment, which drops the carried number; the
    // minimal polynomial and the enclosure name the root again.
    if (value?.type === "map" && value.entries.has("poly")) return fromRecord(value, who);
    const q = fromRix(value);
    if (q && typeof q === "object" && typeof q.numerator === "bigint") return A.fromRational(pairOf(q));
    throw new Error(`${who} expects an exact number or an algebraic number from .shelf.algebraic or .shelf.linalg`);
}

/** A RiX sequence of exact rationals as polynomial coefficients, constant term first. */
export function coefficientsFromRix(value, who) {
    const list = fromRix(value);
    if (!Array.isArray(list) || list.length === 0) {
        throw new Error(`${who} expects coefficients such as [-2, 0, 1] for x^2 - 2 (constant term first)`);
    }
    return list.map((c) => {
        if (!c || typeof c.numerator !== "bigint") throw new Error(`${who}: coefficients must be exact numbers`);
        return pairOf(c);
    });
}

/** The root of `poly` that lies in the record's enclosure (`at`, or `re` and `im`). */
function fromRecord(value, who) {
    const fields = fromRix(value);
    const poly = fields.poly.map((c) => [c.numerator, c.denominator]);
    const complex = fields.re !== undefined;
    const candidates = A.roots(poly, { complex }).map((r) => r.value).filter((a) => {
        if (complex) {
            if (A.isReal(a)) return false;
            const box = a.box(ENCLOSURE_BITS + 8);
            return overlaps(box.re, fields.re) && overlaps(box.im, fields.im);
        }
        if (!A.isReal(a)) return false;
        return overlaps(a.interval(ENCLOSURE_BITS + 8), fields.at);
    });
    if (candidates.length !== 1) throw new Error(`${who}: the record's enclosure does not single out one root of its polynomial`);
    return candidates[0];
}

// Compared through numerator and denominator, so two Core copies still agree.
const less = (a, b) => a.numerator * b.denominator < b.numerator * a.denominator;
const overlaps = ([lo, hi], box) => !less(hi, box.low) && !less(box.high, lo);

support.algebraic = {
    is: (value) => value instanceof A.AlgebraicReal || value instanceof A.ComplexAlgebraic,
    toRix: algebraicToRix,
    fromRix: algebraicFromRix,
};
