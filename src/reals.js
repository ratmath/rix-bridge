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
 *                      takes a double, a double agreed on by both endpoints.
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

function refine(value, width, maxCalls) {
    const fields = [["width", width]];
    if (maxCalls !== undefined) fields.push(["maxcalls", int(maxCalls)], ["maxiterations", int(maxCalls)], ["trace", null]);
    const result = call(value, "REFINE", [map(fields)]);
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

/** Stop only when the entire enclosure rounds to one binary64 value.
 * A zero crossing or an exact midpoint can need extra work. Fail closed
 * when the provider cannot resolve that ambiguity in a finite budget.
 */
export function doubleOf(value, capabilities) {
    if (entry(capabilities, "denotation")?.value !== "singleton") {
        throw new Error("a set of reals was given where one number is needed");
    }
    if (!yes(entry(capabilities, "certified"))) throw new Error("a real without certified containment cannot be rounded");
    for (const bits of [64, 128, 256, 512, 1024, 1152]) {
        const interval = refine(value, new Rational(1n, 1n << BigInt(bits)), bits + 4);
        const lo = rationalToDouble(interval.low);
        const hi = rationalToDouble(interval.high);
        if (Object.is(lo, hi)) return lo;
        if (lo === 0 && hi === 0) return 0;
        if (!yes(entry(capabilities, "arbitraryrefinement"))) break;
    }
    throw new RangeError("could not certify a unique binary64 rounding within the refinement budget");
}

export function rationalToDouble(q) {
    return q.toNumber();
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
