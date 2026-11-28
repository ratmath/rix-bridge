/**
 * The generic bridge: every export of a Shelf library as a RiX call.
 *
 * A library's functions take JavaScript numbers in one place, BigInts in
 * another and Core Rationals in a third. RiX has one kind of exact number, so
 * each argument is converted by the type the library declares for it. Those
 * types are read from the library's index.d.ts by scripts/generate.js and
 * kept in src/manifest/<library>.json as small "shapes":
 *
 *   n number   b bigint   q Core Rational   v RationalInterval   s string
 *   z boolean  a array of a shape           t tuple of shapes
 *   o object with named fields              m Map   e Set
 *   f function returning a shape            c a named object type (a handle)
 *   x anything
 *
 * This module loads no library: a library and its manifest are handed in.
 *
 * Results come back as RiX values: exact numbers stay exact, arrays become
 * sequences, records become maps, and an object with methods becomes a handle
 * whose methods RiX calls as Object.Method(...).
 */

import { Integer, Rational, RationalInterval } from "@ratmath/core";
import * as Core from "@ratmath/core";
import { exact, rixSequence, rixString } from "./convert.js";
import { enter, exactDouble, floatNumber, floatValue, support } from "./support.js";
import { capabilitiesOf, doubleOf, enclosureOf } from "./reals.js";

const HOST = "__host";
const TYPE = "__type";
const ALGEBRAIC = "__ratmathAlgebraic";
const ANALYTIC = "__ratmathAnalytic";
const CALLABLE = new Set(["function", "lambda", "sysref", "partial", "arityCap", "method_lift", "bound_method", "method_builtin", "multifunction"]);
const SKIPPED_MEMBERS = new Set(["constructor", "toJSON", "valueOf", "toLocaleString", "inspect"]);
const DATA_DEPTH = 6;
const REFINED_ONLY = "this argument must be an exact rational, and a real known only by refinement (an oracle, a Cauchy real, ...) is not one; pass a rational from an enclosure of it instead, such as an end of X.Refine({= width=1/10^9 })[:interval]";
const ASYNCHRONOUS = "this call is asynchronous, and RiX host calls are not; use it from JavaScript";

const pascal = (name) => name[0].toUpperCase() + name.slice(1);
const isClass = (value) => typeof value === "function" && /^class[\s{]/.test(Function.prototype.toString.call(value));
const isPlain = (value) => {
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
};
const ownMethods = (value) => Object.keys(value).some((key) => typeof value[key] === "function");
const rational = (n) => new Rational(n.value, 1n);
const isRefinement = (value) => value?.constructor?.name === "Refinement" && typeof value.exact === "function";
/** A library call whose answer can be had early as floats, by its declared return type. */
const refines = (bridge, signature) => bridge.shape(signature?.r)?.c === "Refinement";

/** Core's exact value classes, which RiX holds as they are. */
const CORE_VALUES = ["Integer", "Rational", "RationalInterval", "RationalIntervalSet", "Fraction", "FractionInterval"]
    .map((name) => Core[name]).filter((cls) => typeof cls === "function");
const isCoreValue = (value) => CORE_VALUES.some((cls) => value instanceof cls);

/** The JavaScript object behind a handle, or undefined. */
export function hostOf(value) {
    if (value === null || typeof value !== "object") return undefined;
    const carried = value._ext instanceof Map ? value._ext.get(HOST) : undefined;
    if (carried) return carried.object;
    if (value[ALGEBRAIC]) return value[ALGEBRAIC];
    if (value[ANALYTIC]) return value[ANALYTIC];
    return undefined;
}

/** The single value of an interval whose ends agree, as RiX writes it; otherwise null. */
function point(interval) {
    const low = interval.low ?? interval.start;
    const high = interval.high ?? interval.end;
    return low && high && low.equals(high) ? exact(low) : null;
}

export class LibraryBridge {
    constructor({ name, library, manifest, hooks = {} }) {
        this.name = name;
        this.library = library;
        this.manifest = manifest ?? { functions: {}, classes: {}, consts: {}, types: {}, shapes: [] };
        this.hooks = hooks;
        this.tables = new WeakMap();
    }

    shape(index) {
        return index === undefined || index === null ? undefined : this.manifest.shapes[index];
    }

    // ---- RiX to JavaScript ----

    /** A RiX value as the JavaScript value a parameter of this shape expects. */
    toJs(value, shape, env, top = false) {
        if (value === null || value === undefined) {
            if (shape?.z && !top) return false;
            return top ? undefined : null;
        }
        const host = hostOf(value);
        if (host !== undefined) return host;
        const custom = this.hooks.toJs?.(value, shape);
        if (custom !== undefined) return custom;
        if (value instanceof Integer) return this.integer(value, shape);
        if (value instanceof Rational) return this.fraction(value, shape);
        if (value instanceof RationalInterval) return this.interval(value, shape, env);
        if (typeof value !== "object") return value;
        const double = floatNumber(value);
        if (double !== undefined) return this.double(double, shape);
        if (value.type === "string") {
            // A double comes back from a library as text; hand it on as the double it was.
            if (shape?.n && !shape.s && !shape.x && value.value.trim() !== "" && !Number.isNaN(Number(value.value))) return Number(value.value);
            return value.value;
        }
        if (value.type === "quantity" && value.core) return value.core;
        if (CALLABLE.has(value.type)) return this.callback(value, shape, env);
        if (value.type === "sequence" || value.type === "tuple") return this.list(value.values, shape, env);
        if (value.type === "set") {
            const items = this.list(value.values, shape?.e ? undefined : shape, env);
            return shape?.e || !shape?.a ? new Set(items) : items;
        }
        if (value.type === "shaped" && Array.isArray(value.data) && Array.isArray(value.shape)) {
            return this.list(nest(value.data, value.shape), shape, env);
        }
        if (value.type === "map" && value.entries instanceof Map) {
            // An algebraic number that RiX rebuilt, for instance from saved output.
            if (support.algebraic && value.entries.has("poly") && (value.entries.has("at") || value.entries.has("re"))) return support.algebraic.fromRix(value, "this argument");
        }
        // An oracle, a Cauchy real or another real known by refinement, where a number is wanted.
        if (shape && (shape.n || shape.q || shape.v) && !CALLABLE.has(value.type)) {
            const real = this.real(value, shape);
            if (real !== undefined) return real;
        }
        if (value.type === "map" && value.entries instanceof Map) return this.record(value.entries, shape, env);
        const number = exact(value);
        if (number) return number instanceof Integer ? this.integer(number, shape) : this.fraction(number, shape);
        return value;
    }

    /** A RiX float where the library declares this shape. */
    double(x, shape) {
        if (!shape || shape.x || shape.n) return x;
        if (!Number.isFinite(x)) throw new Error(`${x} cannot be passed here: this argument is an exact number`);
        const value = exactDouble(x);
        return value instanceof Integer ? this.integer(value, shape) : this.fraction(value, shape);
    }

    /** A RiX real known by refinement, as an enclosure or a double; undefined when the value is not one. */
    real(value, shape) {
        const capabilities = capabilitiesOf(value);
        if (!capabilities) return undefined;
        if (shape.v) return enclosureOf(value, capabilities);
        // Where the library takes an exact number, a double of the real would pass for one.
        if (shape.q || !shape.n) throw new Error(REFINED_ONLY);
        return doubleOf(value, capabilities);
    }

    integer(n, shape) {
        const safe = n.value >= -9007199254740991n && n.value <= 9007199254740991n;
        if (!shape || shape.x) return safe ? Number(n.value) : n.value;
        if (shape.q) return rational(n);
        // Where a library takes either, a JavaScript number is the form its own examples use.
        if (shape.n && (safe || !shape.b)) {
            if (!safe) throw new Error(`${n.value} is too large for this argument, which is a JavaScript number`);
            return Number(n.value);
        }
        if (shape.b) return n.value;
        if (shape.s) return n.value.toString();
        if (shape.z) return n.value !== 0n;
        return rational(n);
    }

    fraction(q, shape) {
        if (!shape || shape.x || shape.q) return q;
        if (shape.n) return Number(q.numerator) / Number(q.denominator);
        if (shape.s) return `${q.numerator}/${q.denominator}`;
        if (shape.b) throw new Error(`${q.numerator}/${q.denominator} is not a whole number`);
        return q;
    }

    interval(i, shape, env) {
        const low = i.low ?? i.start;
        const high = i.high ?? i.end;
        if (!shape || shape.v || shape.x) return i;
        if (shape.t || shape.a !== undefined) return this.list([low, high], shape, env);
        const o = shape.o;
        if (o) {
            for (const [a, b] of [["low", "high"], ["lo", "hi"], ["min", "max"], ["from", "to"], ["a", "b"]]) {
                if (a in o && b in o) return { [a]: this.toJs(low, this.shape(o[a]), env), [b]: this.toJs(high, this.shape(o[b]), env) };
            }
        }
        return i;
    }

    list(values, shape, env) {
        if (shape?.t && shape.a === undefined) {
            return values.map((v, k) => this.toJs(v, this.shape(shape.t[k]), env));
        }
        const element = shape?.a !== undefined ? this.shape(shape.a) : undefined;
        return values.map((v) => this.toJs(v, element, env));
    }

    record(entries, shape, env) {
        const fields = shape?.o;
        if (shape?.m && !fields) {
            return new Map([...entries].map(([k, v]) => [k, this.toJs(v, undefined, env)]));
        }
        const names = fields ? Object.keys(fields) : [];
        const out = {};
        for (const [key, entry] of entries) {
            const name = names.find((n) => n === key) ?? names.find((n) => n.toLowerCase() === String(key).toLowerCase()) ?? key;
            out[name] = this.toJs(entry, fields && name in fields ? this.shape(fields[name]) : undefined, env, true);
        }
        return out;
    }

    /** A RiX function as a JavaScript callback. Doubles go in as their exact value. */
    callback(fn, shape, env) {
        const result = shape?.f !== undefined ? this.shape(shape.f) : undefined;
        if (!env?.call) throw new Error("A RiX function cannot be passed here");
        return (...args) => {
            const out = env.call(fn, args.map((a) => this.toRix(a, undefined, { doubles: "exact" })));
            if (out && typeof out.then === "function") throw new Error("A RiX function used as a callback must run synchronously");
            return this.toJs(out, result, env, true);
        };
    }

    // ---- JavaScript to RiX ----

    /** A library result as a RiX value. `shape` is the declared return type, when known. */
    toRix(value, shape, options = {}) {
        if (value === null || value === undefined) return null;
        switch (typeof value) {
            case "boolean": return value ? new Integer(1n) : null;
            case "string": return rixString(value);
            case "bigint": return new Integer(value);
            case "number":
                if (Number.isSafeInteger(value)) return new Integer(BigInt(value));
                if (options.doubles === "exact" && Number.isFinite(value)) return exactDouble(value);
                return floatValue(value);
            case "symbol": return rixString(value.description ?? "");
            case "function": return this.handle(value, shape?.c, shape);
            default:
        }
        if (value instanceof RationalInterval) return point(value) ?? value;
        if (isCoreValue(value)) return value;
        // Algebraic numbers print their exact form and stay exact when passed back.
        if (support.algebraic?.is(value)) return support.algebraic.toRix(value);
        const custom = this.hooks.toRix?.(value, shape);
        if (custom !== undefined) return custom;
        const number = exact(value);
        if (number) return number;
        // A refinement is an answer that can be sharpened; RiX takes the exact one.
        if (isRefinement(value)) return this.toRix(options.quick ? value.quick.value : value.exact(), undefined, options);
        // Not `typeof value.then`: several libraries have a method named then (composition).
        if (value instanceof Promise) {
            value.catch(() => {});
            throw new Error(ASYNCHRONOUS);
        }
        if (Array.isArray(value) || ArrayBuffer.isView(value)) {
            const element = shape?.a !== undefined ? this.shape(shape.a) : undefined;
            return rixSequence(Array.from(value, (v, k) => this.toRix(v, shape?.t ? this.shape(shape.t[k]) : element, options)));
        }
        if (value instanceof Map) {
            const keys = [...value.keys()];
            if (keys.every((k) => typeof k === "string")) {
                return { type: "map", entries: new Map(keys.map((k) => [k, this.toRix(value.get(k), undefined, options)])) };
            }
            return rixSequence(keys.map((k) => rixSequence([this.toRix(k, undefined, options), this.toRix(value.get(k), undefined, options)])));
        }
        if (value instanceof Set) return { type: "set", values: [...value].map((v) => this.toRix(v, undefined, options)) };
        if (value instanceof Error) return rixString(value.message);
        if (isPlain(value) && !ownMethods(value) && !shape?.c) {
            const fields = shape?.o;
            const entries = new Map(Object.keys(value).map((k) => [k, this.toRix(value[k], fields && k in fields ? this.shape(fields[k]) : undefined, options)]));
            return { type: "map", entries, _ext: fieldReaders(entries) };
        }
        return this.handle(value, shape?.c, shape);
    }

    /** Plain data from an object's own fields, for .Data() on a handle. */
    data(value, depth = 0, seen = new Set()) {
        if (value === null || typeof value !== "object" || isCoreValue(value)) {
            return typeof value === "function" ? null : this.toRix(value);
        }
        if (seen.has(value) || depth > DATA_DEPTH) return rixString("…");
        seen.add(value);
        let out;
        if (Array.isArray(value) || ArrayBuffer.isView(value)) out = rixSequence(Array.from(value, (v) => this.data(v, depth + 1, seen)));
        else if (value instanceof Set) out = rixSequence([...value].map((v) => this.data(v, depth + 1, seen)));
        else if (value instanceof Map) out = rixSequence([...value].map(([k, v]) => rixSequence([this.data(k, depth + 1, seen), this.data(v, depth + 1, seen)])));
        else {
            out = { type: "map", entries: new Map() };
            for (const key of Object.keys(value)) {
                if (key.startsWith("_") || typeof value[key] === "function") continue;
                out.entries.set(key, this.data(value[key], depth + 1, seen));
            }
        }
        seen.delete(value);
        return out;
    }

    // ---- handles ----

    typeInfo(object, hint) {
        const types = this.manifest.types;
        // Unnamed object types are numbered by the generator; RiX shows them as plain objects.
        if (hint && types[hint]) return [/^Object\d+$/.test(hint) ? "Object" : hint, types[hint]];
        for (let proto = Object.getPrototypeOf(object); proto && proto !== Object.prototype; proto = Object.getPrototypeOf(proto)) {
            const name = proto.constructor?.name;
            if (name && types[name]) return [name, types[name]];
        }
        const name = typeof object === "function" ? "Function" : object.constructor?.name;
        return [name && name !== "Object" ? name : "Object", null];
    }

    /** The methods an object inherits, shared by every handle of the same class and declared type. */
    inherited(object, typeName, info) {
        const proto = Object.getPrototypeOf(object);
        if (!proto || proto === Object.prototype || proto === Function.prototype) return new Map();
        let byType = this.tables.get(proto);
        if (!byType) this.tables.set(proto, (byType = new Map()));
        if (byType.has(typeName)) return byType.get(typeName);
        const table = new Map();
        for (let p = proto; p && p !== Object.prototype && p !== Function.prototype; p = Object.getPrototypeOf(p)) {
            for (const key of Object.getOwnPropertyNames(p)) {
                if (key.startsWith("_") || SKIPPED_MEMBERS.has(key) || table.has(key.toUpperCase())) continue;
                const descriptor = Object.getOwnPropertyDescriptor(p, key);
                if (typeof descriptor.value === "function") {
                    table.set(key.toUpperCase(), this.member(key, info, typeName, "method"));
                    if (refines(this, info?.m?.[key])) table.set(`${key}Quick`.toUpperCase(), this.member(key, info, typeName, "method", true));
                }
                else if (descriptor.get) table.set(key.toUpperCase(), this.member(key, info, typeName, "field"));
            }
        }
        byType.set(typeName, table);
        return table;
    }

    member(key, info, typeName, kind, quick = false) {
        const bridge = this;
        const label = `${typeName}.${pascal(key)}${quick ? "Quick" : ""}`;
        return {
            type: "method_builtin",
            name: pascal(key) + (quick ? "Quick" : ""),
            impl(args, context, evaluate, invoke) {
                enter(context, evaluate);
                const self = hostOf(args[0]);
                if (self === undefined) throw new Error(`${label}: the receiver is not a ${typeName} from the ${bridge.name} library`);
                const value = self[key];
                if (kind === "field" && typeof value !== "function") {
                    if (args.length > 1) throw new Error(`${label} is a value, not a function; call it with no arguments`);
                    return bridge.guard(label, () => bridge.toRix(value, bridge.shape(info?.g?.[key])));
                }
                return bridge.invoke(label, value, self, info?.m?.[key], args.slice(1), { context, evaluate, invoke }, false, quick);
            },
        };
    }

    /** A JavaScript object (or function) as a RiX value that carries it. */
    handle(object, hint, shape) {
        const [typeName, info] = this.typeInfo(object, hint);
        const ext = new Map(this.inherited(object, typeName, info));
        for (const key of Object.keys(object)) {
            if (key.startsWith("_") || ext.has(key.toUpperCase())) continue;
            ext.set(key.toUpperCase(), this.member(key, info, typeName, typeof object[key] === "function" ? "method" : "field"));
        }
        const bridge = this;
        const builtin = (name, impl) => { if (!ext.has(name.toUpperCase())) ext.set(name.toUpperCase(), { type: "method_builtin", name, impl }); };
        if (typeof object === "function") {
            const call = { p: [], r: shape?.f, rest: undefined };
            builtin("Call", (args, context, evaluate, invoke) => enter(context, evaluate) ?? bridge.invoke(`${typeName}.Call`, object, undefined, call, args.slice(1), { context, evaluate, invoke }));
        }
        builtin("Data", () => bridge.data(object));
        builtin("Help", (args) => bridge.memberHelp(typeName, info, ext, args[1]));
        ext.set(TYPE, rixString(typeName));
        ext.set(HOST, { type: "host_object", object });

        const entries = new Map([["type", rixString(typeName)]]);
        const text = describe(object);
        if (text !== null) entries.set("text", rixString(text));
        else if (typeof object !== "function") {
            for (const key of Object.keys(object)) {
                const v = object[key];
                if (key.startsWith("_") || entries.has(key)) continue;
                if (v === null || ["string", "number", "bigint", "boolean"].includes(typeof v) || isCoreValue(v)) entries.set(key, this.toRix(v));
            }
        }
        return { type: "map", entries, _ext: ext };
    }

    memberHelp(typeName, info, ext, which) {
        const names = [...ext.values()].filter((v) => v?.type === "method_builtin").map((v) => v.name).sort();
        if (which?.type !== "string") return rixSequence(names.map(rixString));
        const key = Object.keys(info?.m ?? {}).find((k) => k.toLowerCase() === which.value.toLowerCase());
        if (key) return rixString(helpText(info.m[key], `${typeName}.`));
        const found = names.find((n) => n.toLowerCase() === which.value.toLowerCase());
        return rixString(found ? `${typeName}.${found}` : `${typeName} has no ${which.value}`);
    }

    // ---- calls ----

    guard(label, run) {
        try {
            return run();
        } catch (error) {
            if (error?.bridgeLabelled) throw error;
            const wrapped = new Error(`${label}: ${error?.message ?? error}`, { cause: error });
            wrapped.bridgeLabelled = true;
            throw wrapped;
        }
    }

    /** Call a library function with RiX arguments, converted by its declared parameter types. */
    invoke(label, fn, self, signature, rixArgs, runtime, construct = false, quick = false) {
        return this.guard(label, () => {
            if (signature && this.shape(signature.r)?.p) throw new Error(ASYNCHRONOUS);
            const env = {
                call: runtime?.invoke ? (callable, args) => runtime.invoke(callable, args, runtime.context, runtime.evaluate) : null,
            };
            const args = rixArgs.map((arg, index) => {
                let shape;
                if (signature) {
                    shape = signature.rest && index >= signature.rest.at ? this.shape(signature.rest.s) : this.shape(signature.p[index]);
                }
                return this.toJs(arg, shape, env, true);
            });
            while (args.length && args[args.length - 1] === undefined) args.pop();
            const result = construct ? new fn(...args) : fn.apply(self, args);
            return this.toRix(result, signature ? this.shape(signature.r) : undefined, quick ? { quick: true } : {});
        });
    }

    /** Every RiX name the library answers to, with how to run it. */
    helpers() {
        const { library, manifest, name } = this;
        const helpers = new Map();
        const signatures = new Map();
        const add = (rixName, run, signature) => {
            if (helpers.has(rixName.toUpperCase())) return false;
            helpers.set(rixName.toUpperCase(), { name: rixName, run });
            if (signature) signatures.set(rixName.toUpperCase(), signature);
            return true;
        };
        const keys = Object.keys(library).filter((key) => !key.startsWith("_") && key !== "default");
        const quick = [];
        // Functions first: where a class Graph has a factory graph, .Graph(...) is the factory.
        for (const key of keys) {
            const value = library[key];
            if (typeof value !== "function" || isClass(value)) continue;
            const signature = manifest.functions[key];
            add(pascal(key), (args, runtime) => this.invoke(`${name}.${pascal(key)}`, value, undefined, signature, args, runtime), signature);
            // An answer that the library refines is also there early, as floats: Det and DetQuick.
            if (refines(this, signature)) quick.push([key, value, signature]);
        }
        for (const key of keys) {
            const value = library[key];
            if (!isClass(value)) continue;
            const info = manifest.classes[key];
            // A class whose name a factory already has (Graph and graph) is still there as GraphClass.
            const className = helpers.has(key.toUpperCase()) ? `${pascal(key)}Class` : pascal(key);
            add(className, (args, runtime) => this.invoke(`${name}.${className}`, value, undefined, info?.ctor, args, runtime, true), info?.ctor);
            for (const member of Object.getOwnPropertyNames(value)) {
                if (["length", "name", "prototype"].includes(member) || member.startsWith("_")) continue;
                const rixName = pascal(key) + pascal(member);
                if (typeof value[member] === "function") {
                    const declared = info?.statics?.m?.[member];
                    const signature = declared && { ...declared, sig: declared.sig?.map((text) => pascal(key) + pascal(text)) };
                    add(rixName, (args, runtime) => this.invoke(`${name}.${rixName}`, value[member], value, signature, args, runtime), signature);
                } else {
                    add(rixName, () => this.guard(`${name}.${rixName}`, () => this.toRix(value[member], this.shape(info?.statics?.g?.[member]))));
                }
            }
        }
        for (const key of keys) {
            const value = library[key];
            if (typeof value === "function") continue;
            // A value whose name a function already has (CONSTANTS and constants) is still there as CONSTANTSValue.
            const valueName = helpers.has(key.toUpperCase()) ? `${pascal(key)}Value` : pascal(key);
            add(valueName, () => this.guard(`${name}.${valueName}`, () => this.toRix(value, this.shape(manifest.consts[key]?.r))), manifest.consts[key]);
        }
        for (const [key, value, signature] of quick) {
            const rixName = `${pascal(key)}Quick`;
            const text = { ...signature, sig: signature.sig?.map((line) => line.replace(/^(\w+)/, "$1Quick")), doc: `The float preview of ${pascal(key)}: fast, not certified.` };
            add(rixName, (args, runtime) => this.invoke(`${name}.${rixName}`, value, undefined, signature, args, runtime, false, true), text);
        }
        return { helpers, signatures };
    }
}

/**
 * Readers for a record's fields, so R.Payment() works beside R[:payment] and a
 * caller need not know whether a result is a record or an object with methods.
 */
function fieldReaders(entries) {
    const ext = new Map();
    for (const key of entries.keys()) {
        if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(key) || ext.has(key.toUpperCase())) continue;
        ext.set(key.toUpperCase(), {
            type: "method_builtin",
            name: pascal(key),
            impl(args) {
                if (args.length > 1) throw new Error(`${pascal(key)} is a field; read it with no arguments`);
                return args[0]?.entries?.get(key) ?? null;
            },
        });
    }
    return ext;
}

/** Rows of a flat tensor, by its shape. */
function nest(data, shape) {
    if (shape.length <= 1) return { type: "sequence", values: data };
    const step = data.length / shape[0];
    const rows = [];
    for (let k = 0; k < shape[0]; k++) rows.push(nest(data.slice(k * step, (k + 1) * step), shape.slice(1)));
    return { type: "sequence", values: rows };
}

/** An object's own text, when it has one. */
function describe(object) {
    if (typeof object === "function") return object.name ? `function ${object.name}` : "function";
    if (typeof object.toString !== "function" || object.toString === Object.prototype.toString) return null;
    try {
        const text = String(object);
        return text.startsWith("[object ") ? null : text;
    } catch {
        return null;
    }
}

function helpText(signature, prefix = "") {
    const lines = (signature.sig ?? []).map((s) => prefix + pascal(s));
    if (signature.doc) lines.push(signature.doc);
    return lines.join("\n");
}

/**
 * Every call of one library, by RiX name in capitals. `curated` may give
 * hand-written helpers that replace generic ones, a `setup` step, and
 * conversion hooks.
 */
export function buildLibrary({ name, library, manifest, curated = {}, systemContext, registry }) {
    const bridge = new LibraryBridge({ name, library, manifest, hooks: curated.hooks });
    curated.setup?.({ systemContext, registry, bridge });
    const { helpers, signatures } = bridge.helpers();
    const calls = new Map();
    const set = (rixName, impl) => calls.set(rixName.toUpperCase(), { name: rixName, impl });
    for (const { name: rixName, run } of helpers.values()) {
        set(rixName, (args, context, evaluate, invoke) => run(args.slice(1), { context, evaluate, invoke }));
    }
    for (const [rixName, helper] of curated.helpers ?? []) {
        const generic = helpers.get(rixName.toUpperCase());
        if (generic) {
            const raw = `${generic.name}Raw`;
            set(raw, (args, context, evaluate, invoke) => generic.run(args.slice(1), { context, evaluate, invoke }));
            if (signatures.has(rixName.toUpperCase())) signatures.set(raw.toUpperCase(), signatures.get(rixName.toUpperCase()));
        }
        set(rixName, (args, context, evaluate, invoke) => helper(args.slice(1), { context, evaluate, invoke, bridge }));
    }
    const curatedNames = new Set([...(curated.helpers?.keys() ?? [])].map((n) => n.toUpperCase()));
    const help = (which) => {
        const key = which.toUpperCase();
        if (!calls.has(key)) return `${name} has no ${which}`;
        if (curatedNames.has(key)) return curated.help?.[calls.get(key).name] ?? `${calls.get(key).name}: adapted for RiX; see the rix-bridge README`;
        if (signatures.has(key)) return helpText(signatures.get(key));
        return calls.get(key).name;
    };
    return { bridge, calls, help, names: [...calls.values()].map((call) => call.name).sort() };
}
