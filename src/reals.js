/**
 * Real numbers that are known by refinement, across the RiX boundary.
 *
 * RiX has several kinds of real that are not rational: oracles, Cauchy reals,
 * continued fractions, algebraic reals, balls. They share one protocol: a
 * value answers NumericsCapabilities() and Refine(request) with a certified
 * rational enclosure as narrow as asked. The bridge speaks that protocol in
 * both directions.
 *
 *   RiX to a library   where the library takes an interval, the real is
 *                      refined and its certified enclosure is passed; where it
 *                      takes a double, the centre of a narrow enclosure.
 *                      Where it needs an exact rational the real is refused,
 *                      because no rational is the real.
 *   library to RiX     a library number that can be refined without limit (an
 *                      algebraic real) answers the same two calls, so
 *                      .oracle.From, .numerics and the rest accept it.
 */

import { CertifiedApproximation, Integer, Rational, RationalInterval } from "@ratmath/core";
import { support } from "./support.js";

const text = (value) => ({ type: "string", value: String(value) });
const map = (entries) => ({ type: "map", entries: new Map(entries) });
const sequence = (values) => ({ type: "sequence", values });
const int = (n) => new Integer(BigInt(n));
const ONE = int(1);
const DEFAULT_BITS = 64;
const MAX_BITS = 1 << 20;

function entry(value, key) {
    if (!(value?.entries instanceof Map)) return null;
    for (const [candidate, item] of value.entries) if (String(candidate).toLowerCase() === key) return item;
    return null;
}
const yes = (value) => value instanceof Integer && value.value !== 0n;
const call = (value, name, args = []) => support.runtime.evaluate({ fn: "CALL_METHOD", args: [value, name, ...args] }, support.runtime.context);

/** What a RiX value says about itself as a real, or null when it is not a refinable real. */
export function capabilitiesOf(value) {
    if (!support.runtime || value === null || typeof value !== "object") return null;
    if (value instanceof Integer || value instanceof Rational || value instanceof RationalInterval) return null;
    try {
        const capabilities = call(value, "NUMERICSCAPABILITIES");
        return entry(capabilities, "schema")?.value === "rix.numerics.capabilities@1" ? capabilities : null;
    } catch {
        return null;
    }
}

function refine(value, width) {
    const result = call(value, "REFINE", [map([["width", width]])]);
    if (result instanceof Promise) {
        result.catch(() => {});
        throw new Error("this real refines asynchronously, and library calls are not asynchronous");
    }
    const interval = entry(result, "interval");
    if (!(interval instanceof RationalInterval) || !yes(entry(result, "certified"))) {
        throw new Error("the real gave no certified enclosure");
    }
    return interval;
}

const width = (i) => i.high.subtract(i.low);

/**
 * A certified enclosure of a RiX real, narrower than 2^-bits when the real can
 * be refined that far. Throws when the value cannot certify an enclosure.
 */
export function enclosureOf(value, capabilities, bits = DEFAULT_BITS) {
    if (!yes(entry(capabilities, "certified"))) {
        throw new Error(`a ${entry(capabilities, "backend")?.value ?? "real"} value here carries no certified enclosure`);
    }
    return refine(value, new Rational(1n, 1n << BigInt(bits)));
}

/** A RiX real as the nearest double the bridge can certify: the centre of a narrow enclosure. */
export function doubleOf(value, capabilities) {
    if (entry(capabilities, "denotation")?.value !== "singleton") {
        throw new Error("a set of reals was given where one number is needed");
    }
    let interval = enclosureOf(value, capabilities);
    // A small real needs a narrower enclosure for its double to be right to the last bits.
    const magnitude = interval.low.abs().lessThan(interval.high.abs()) ? interval.low.abs() : interval.high.abs();
    const straddles = interval.low.numerator <= 0n && interval.high.numerator >= 0n;
    if (!straddles && yes(entry(capabilities, "arbitraryrefinement")) && width(interval).multiply(new Rational(1n << 60n, 1n)).greaterThan(magnitude)) {
        interval = refine(value, magnitude.divide(new Rational(1n << 62n, 1n)));
    }
    const centre = interval.low.add(interval.high).divide(new Rational(2n, 1n));
    return rationalToDouble(centre);
}

/** A rational as a double, without overflow in the numerator or denominator. */
export function rationalToDouble(q) {
    const n = q.numerator < 0n ? -q.numerator : q.numerator;
    const d = q.denominator;
    if (n === 0n) return 0;
    const shift = BigInt(d.toString(2).length - n.toString(2).length + 64);
    const scaled = shift >= 0n ? (n << shift) / d : n / (d << -shift);
    const value = Number(scaled) * 2 ** -Number(shift);
    return q.numerator < 0n ? -value : value;
}

/** The number of bits b with 2^-b no wider than a requested width. */
function bitsFor(requested) {
    const ratio = requested.denominator / requested.numerator + 1n;
    return Math.min(MAX_BITS, Math.max(1, ratio.toString(2).length));
}

function asRational(value) {
    if (value instanceof Rational) return value;
    if (value instanceof Integer) return new Rational(value.value, 1n);
    return null;
}

/**
 * Give a RiX record the refinement protocol. `enclose(bits)` returns exact
 * [low, high] Rationals no wider than 2^-bits; `backend` names the library.
 */
export function addRealMethods(ext, { backend, representation, enclose }) {
    const capabilities = () => map([
        ["valuekind", text("numericsCapabilities")],
        ["schema", text("rix.numerics.capabilities@1")],
        ["backend", text(backend)],
        ["representation", text(representation)],
        ["denotation", text("singleton")],
        ["operations", sequence([text("enclose"), text("refine")])],
        ["evidencelevels", sequence([text("proof")])],
        ["certified", ONE],
        ["arbitraryrefinement", ONE],
        ["deterministic", ONE],
        ["minimumwidth", new Rational(0n, 1n)],
    ]);
    const answer = (operation) => (args) => {
        const request = args[1];
        const requested = asRational(entry(request, "absolutewidth")) ?? asRational(entry(request, "width")) ?? new Rational(1n, 1000n);
        if (requested.numerator <= 0n) throw new Error("A refinement width must be positive");
        const [low, high] = enclose(bitsFor(requested));
        const interval = new RationalInterval(low, high);
        const achieved = high.subtract(low);
        const goalMet = achieved.lessThanOrEqual(requested);
        const status = goalMet ? "enclosed" : "resolutionFloor";
        const centre = low.add(high).divide(new Rational(2n, 1n));
        return map([
            ["valuekind", text("enclosure")],
            ["schema", text("rix.numerics.enclosure@1")],
            ["status", text(status)],
            ["interval", interval],
            ["certified", ONE],
            ["goalmet", goalMet ? ONE : null],
            ["requestedwidth", requested],
            ["achievedwidth", achieved],
            ["approximation", new CertifiedApproximation(centre, interval, {
                representation: { kind: "derived", reason: status, original: null, requested, achieved, provider: backend },
            })],
            ["evidencelevel", text("proof")],
            ["backend", text(backend)],
            ["operation", text(entry(request, "operation")?.value ?? operation)],
            ["work", map([["calls", ONE], ["iterations", ONE], ["exhausted", null]])],
            ["diagnostics", sequence([])],
        ]);
    };
    // A library object may have a refine of its own (AlgebraicReal.refine(bits)); it keeps
    // answering anything that is not a refinement request.
    const set = (name, impl) => {
        const own = ext.get(name.toUpperCase());
        ext.set(name.toUpperCase(), {
            type: "method_builtin",
            name,
            impl: (args, ...rest) => (own && args.length > 1 && args[1]?.type !== "map" ? own.impl(args, ...rest) : impl(args, ...rest)),
        });
    };
    set("NumericsCapabilities", capabilities);
    set("Refine", answer("refine"));
    set("Enclose", answer("enclose"));
}
