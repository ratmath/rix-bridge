/**
id: ratmath-algebraic
description: Exact algebraic numbers, roots, factoring, exact trigonometry, continued fractions and number theory from @ratmath/algebraic.
kind: host
mount: algebraic
exports: [Sqrt, Root, Add, Sub, Mul, Div, Pow, Compare, Format, Roots, Factor, MinimalPolynomial, Enclose, CosPi, SinPi, TanPi, ContinuedFraction, Convergents, FromContinuedFraction, FactorInteger, Totient]
groups: [Algebra, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

import * as A from "@ratmath/algebraic";
import { exact, fromRix, rixString, toRix } from "../../src/convert.js";
import { algebraicFromRix, algebraicToRix, coefficientsFromRix } from "../../src/algebraic-value.js";
import { collectionInstaller, options } from "../../src/host.js";

const num = (value, who) => algebraicFromRix(value, who);
const whole = (value, who) => {
    const q = fromRix(value);
    if (!q || q.denominator !== 1n) throw new Error(`${who} expects a whole number`);
    return q.numerator;
};
const ratioPair = (value, who) => {
    const q = fromRix(value);
    if (!q || typeof q.numerator !== "bigint") throw new Error(`${who} expects an exact rational`);
    return [q.numerator, q.denominator];
};
const binary = (op, who) => ([a, b]) => algebraicToRix(op(num(a, who), num(b, who)));
const rootRecords = (found) => ({
    type: "sequence",
    values: found.map((r) => toRixRecord({ value: algebraicToRix(r.value), multiplicity: r.multiplicity })),
});
// A record whose values are already RiX values.
const toRixRecord = (fields) => ({ type: "map", entries: new Map(Object.entries(fields).map(([k, v]) => [k, typeof v === "number" ? exact(v) : v])) });

export const HELPERS = new Map([
    ["Sqrt", ([x]) => algebraicToRix(A.sqrt(num(x, ".algebraic.Sqrt")))],
    ["Root", ([x, n]) => algebraicToRix(A.nthRoot(num(x, ".algebraic.Root"), Number(whole(n, ".algebraic.Root"))))],
    ["Add", binary(A.add, ".algebraic.Add")],
    ["Sub", binary(A.sub, ".algebraic.Sub")],
    ["Mul", binary(A.mul, ".algebraic.Mul")],
    ["Div", binary(A.div, ".algebraic.Div")],
    ["Pow", ([x, k]) => algebraicToRix(A.pow(num(x, ".algebraic.Pow"), Number(whole(k, ".algebraic.Pow"))))],
    ["Compare", ([a, b]) => exact(A.compare(num(a, ".algebraic.Compare"), num(b, ".algebraic.Compare")))],
    ["Format", ([x]) => rixString(A.format(num(x, ".algebraic.Format")))],
    ["Roots", ([p, o]) => rootRecords(A.roots(coefficientsFromRix(p, ".algebraic.Roots"), { complex: Boolean(options(o).complex) }))],
    ["Factor", ([p]) => {
        const { content, factors } = A.factor(coefficientsFromRix(p, ".algebraic.Factor").map(([n, d]) => {
            if (d !== 1n) throw new Error(".algebraic.Factor expects integer coefficients");
            return n;
        }));
        return toRix({ content, factors: factors.map((f) => ({ factor: f.factor, multiplicity: f.multiplicity })) });
    }],
    ["MinimalPolynomial", ([x]) => toRix(A.minimalPolynomial(num(x, ".algebraic.MinimalPolynomial")))],
    ["Enclose", ([x, o]) => {
        const a = num(x, ".algebraic.Enclose");
        const bits = Math.ceil((options(o).digits ?? 20) * Math.log2(10)) + 2;
        if (A.isReal(a)) {
            const [low, high] = a.interval(bits);
            return toRix({ low, high });
        }
        const box = a.box(bits);
        return toRix({ re: { low: box.re[0], high: box.re[1] }, im: { low: box.im[0], high: box.im[1] } });
    }],
    ["CosPi", ([r]) => algebraicToRix(A.cosPi(ratioPair(r, ".algebraic.CosPi")))],
    ["SinPi", ([r]) => algebraicToRix(A.sinPi(ratioPair(r, ".algebraic.SinPi")))],
    ["TanPi", ([r]) => algebraicToRix(A.tanPi(ratioPair(r, ".algebraic.TanPi")))],
    ["ContinuedFraction", ([x, n]) => toRix(A.continuedFraction(num(x, ".algebraic.ContinuedFraction"), n ? Number(whole(n, ".algebraic.ContinuedFraction")) : 20))],
    ["Convergents", ([terms]) => toRix(A.convergents(fromRix(terms).map((t) => t.numerator)))],
    ["FromContinuedFraction", ([terms, period]) => algebraicToRix(A.fromContinuedFraction(
        fromRix(terms).map((t) => t.numerator),
        period ? fromRix(period).map((t) => t.numerator) : null,
    ))],
    ["FactorInteger", ([n]) => toRix(A.factorInteger(whole(n, ".algebraic.FactorInteger")))],
    ["Totient", ([n]) => toRix(A.totient(whole(n, ".algebraic.Totient")))],
]);

export const install = collectionInstaller(HELPERS);
