import * as A from "ratmath/algebraic";
// Continued fractions moved to numtheory; .shelf.algebraic keeps answering to the old names.
import { continuedFraction, convergents, fromContinuedFraction } from "ratmath/numtheory";
import { exact, fromRix, rixString, toRix } from "../convert.js";
import { algebraicFromRix, algebraicToRix, coefficientsFromRix } from "../algebraic-value.js";
import { options, whole, safeNumber } from "../host.js";

const num = (value, who) => algebraicFromRix(value, who);
const fractionTerms = (terms) => {
    const values = fromRix(terms);
    if (!Array.isArray(values)) throw new Error("continued fraction terms must be a sequence");
    return values.map((v) => whole(v, "each continued fraction term"));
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
    ["Sqrt", ([x]) => algebraicToRix(A.sqrt(num(x, ".shelf.algebraic.Sqrt")))],
    ["Root", ([x, n]) => algebraicToRix(A.nthRoot(num(x, ".shelf.algebraic.Root"), safeNumber(whole(n, ".shelf.algebraic.Root"), "root degree")))],
    ["Add", binary(A.add, ".shelf.algebraic.Add")],
    ["Sub", binary(A.sub, ".shelf.algebraic.Sub")],
    ["Mul", binary(A.mul, ".shelf.algebraic.Mul")],
    ["Div", binary(A.div, ".shelf.algebraic.Div")],
    ["Pow", ([x, k]) => algebraicToRix(A.pow(num(x, ".shelf.algebraic.Pow"), whole(k, ".shelf.algebraic.Pow")))],
    ["Compare", ([a, b]) => exact(A.compare(num(a, ".shelf.algebraic.Compare"), num(b, ".shelf.algebraic.Compare")))],
    ["Format", ([x]) => rixString(A.format(num(x, ".shelf.algebraic.Format")))],
    ["Roots", ([p, o]) => rootRecords(A.roots(coefficientsFromRix(p, ".shelf.algebraic.Roots"), { complex: Boolean(options(o).complex) }))],
    ["Factor", ([p]) => {
        const { content, factors } = A.factor(coefficientsFromRix(p, ".shelf.algebraic.Factor").map(([n, d]) => {
            if (d !== 1n) throw new Error(".shelf.algebraic.Factor expects integer coefficients");
            return n;
        }));
        return toRix({ content, factors: factors.map((f) => ({ factor: f.factor, multiplicity: f.multiplicity })) });
    }],
    ["MinimalPolynomial", ([x]) => toRix(A.minimalPolynomial(num(x, ".shelf.algebraic.MinimalPolynomial")))],
    ["Enclose", ([x, o]) => {
        const a = num(x, ".shelf.algebraic.Enclose");
        const bits = Math.ceil((options(o).digits ?? 20) * Math.log2(10)) + 2;
        if (A.isReal(a)) {
            const [low, high] = a.interval(bits);
            return toRix({ low, high });
        }
        const box = a.box(bits);
        return toRix({ re: { low: box.re[0], high: box.re[1] }, im: { low: box.im[0], high: box.im[1] } });
    }],
    ["CosPi", ([r]) => algebraicToRix(A.cosPi(ratioPair(r, ".shelf.algebraic.CosPi")))],
    ["SinPi", ([r]) => algebraicToRix(A.sinPi(ratioPair(r, ".shelf.algebraic.SinPi")))],
    ["TanPi", ([r]) => algebraicToRix(A.tanPi(ratioPair(r, ".shelf.algebraic.TanPi")))],
    ["ContinuedFraction", ([x, n]) => toRix(continuedFraction(num(x, ".shelf.algebraic.ContinuedFraction"), n ? safeNumber(whole(n, ".shelf.algebraic.ContinuedFraction"), "term count") : 20))],
    ["Convergents", ([terms]) => toRix(convergents(fractionTerms(terms)))],
    ["FromContinuedFraction", ([terms, period]) => algebraicToRix(fromContinuedFraction(
        fractionTerms(terms),
        period ? fractionTerms(period) : null,
    ))],
    ["FactorInteger", ([n]) => toRix(A.factorInteger(whole(n, ".shelf.algebraic.FactorInteger")))],
    ["Totient", ([n]) => toRix(A.totient(whole(n, ".shelf.algebraic.Totient")))],
]);

