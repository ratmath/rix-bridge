/**
 * Reads each Shelf library's type declarations and writes what the bridge
 * needs at run time:
 *
 *   src/manifest/<library>.json     how each argument is passed (a JavaScript
 *                                   number, a BigInt, a Core Rational, ...),
 *                                   which object type each call returns, and
 *                                   the signature text that .Help shows
 *   plugins/<library>/<library>.plugin.rix.js   the plugin header and installer
 *
 *   bun scripts/generate.js
 *
 * Run it again whenever the libraries change.
 */

import ts from "typescript";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LIBRARIES } from "./libraries.js";
import { curated } from "../src/curated/index.js";
import { LibraryBridge } from "../src/library.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(root, "package.json"));
const EXACT = new Set(["Rational", "Integer", "Fraction"]);
const MAX_DEPTH = 5;
const SIGNATURE_LIMIT = 400;

function manifestFor(entry) {
    const library = entry.name;
    const [typesPackage, typesFile] = entry.types ?? [`@ratmath/${library}`, "index.d.ts"];
    const file = require.resolve(`${typesPackage}/package.json`).replace(/package\.json$/, typesFile);
    const program = ts.createProgram([file], {
        noEmit: true, skipLibCheck: true, strict: true,
        target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext,
        moduleResolution: ts.ModuleResolutionKind.Bundler,
    });
    const checker = program.getTypeChecker();
    const source = program.getSourceFile(file);
    const moduleSymbol = checker.getSymbolAtLocation(source);
    if (!moduleSymbol) throw new Error(`${library}: no module symbol in ${file}`);

    const shapes = [];
    const shapeIndex = new Map();
    const types = {};
    const pendingTypes = [];
    const seenTypes = new Set();
    const anonymousNames = new Map();

    const intern = (shape) => {
        const key = JSON.stringify(shape);
        if (!shapeIndex.has(key)) { shapeIndex.set(key, shapes.length); shapes.push(shape); }
        return shapeIndex.get(key);
    };

    const merge = (into, from) => {
        for (const [key, value] of Object.entries(from)) {
            if (key === "o") into.o = { ...(into.o ?? {}), ...value };
            else if (key === "a" && into.a !== undefined) into.a = intern(mergeShapes(shapes[into.a], shapes[value]));
            else if (into[key] === undefined) into[key] = value;
        }
        return into;
    };
    const mergeShapes = (a, b) => merge(merge({}, a), b);

    const hasMethods = (type) => type.getProperties().some((p) => {
        const t = checker.getTypeOfSymbolAtLocation(p, source);
        return t.getCallSignatures().length > 0;
    });

    /** How a value of this type crosses the boundary. */
    function shapeOf(type, depth = 0, stack = []) {
        const F = ts.TypeFlags;
        if (type.flags & (F.Any | F.Unknown | F.TypeParameter | F.IndexedAccess | F.Conditional)) return { x: 1 };
        if (type.flags & (F.Null | F.Undefined | F.Void | F.Never)) return {};
        if (type.flags & F.NumberLike) return { n: 1 };
        if (type.flags & F.BigIntLike) return { b: 1 };
        if (type.flags & F.StringLike) return { s: 1 };
        if (type.flags & F.BooleanLike) return { z: 1 };
        if (type.isUnionOrIntersection()) {
            const out = {};
            for (const member of type.types) merge(out, shapeOf(member, depth, stack));
            return out;
        }
        if (!(type.flags & F.Object)) return { x: 1 };
        if (depth > MAX_DEPTH || stack.includes(type)) return { x: 1 };
        const next = [...stack, type];
        if (checker.isTupleType(type)) {
            return { t: checker.getTypeArguments(type).map((t) => intern(shapeOf(t, depth + 1, next))) };
        }
        if (checker.isArrayType(type)) {
            return { a: intern(shapeOf(checker.getTypeArguments(type)[0], depth + 1, next)) };
        }
        const name = (type.aliasSymbol ?? type.symbol)?.name;
        const symbolName = type.symbol?.name;
        if (EXACT.has(symbolName)) return { q: 1 };
        if (symbolName === "RationalInterval") return { v: 1 };
        if (symbolName === "Map" || symbolName === "ReadonlyMap") return { m: 1 };
        if (symbolName === "Set" || symbolName === "ReadonlySet") return { e: 1 };
        if (symbolName === "Promise") return { p: 1 };
        if (["Iterable", "IterableIterator", "Generator", "Iterator", "ArrayLike"].includes(symbolName)) {
            const [inner] = checker.getTypeArguments(type);
            return { a: intern(inner ? shapeOf(inner, depth + 1, next) : { x: 1 }), it: 1 };
        }
        const calls = type.getCallSignatures();
        if (calls.length) return { f: intern(shapeOf(calls[0].getReturnType(), depth + 1, next)) };
        // Browser and built-in objects (canvas contexts, DOM nodes) pass through untouched.
        const declaration = type.symbol?.declarations?.[0];
        if (declaration && program.isSourceFileDefaultLibrary(declaration.getSourceFile())) return { x: 1 };
        // A re-exported module (discrete.logic) is named by its file path, which differs between machines.
        const named = symbolName && symbolName !== "__type" && symbolName !== "__object" && !symbolName.startsWith('"');
        const isClass = type.symbol && (type.symbol.flags & ts.SymbolFlags.Class);
        if (named && (isClass || hasMethods(type))) {
            if (!seenTypes.has(symbolName)) { seenTypes.add(symbolName); pendingTypes.push([symbolName, type]); }
            return { c: symbolName };
        }
        // An unnamed object with methods (a namespace such as stats.fast, or a record of functions)
        // still needs its methods' parameter types, so it gets a name of its own.
        if (hasMethods(type)) {
            let anonymous = anonymousNames.get(type);
            if (!anonymous) {
                anonymous = `Object${anonymousNames.size + 1}`;
                anonymousNames.set(type, anonymous);
                pendingTypes.push([anonymous, type]);
            }
            return { c: anonymous };
        }
        const o = {};
        for (const property of type.getProperties()) {
            if (property.name.startsWith("_")) continue;
            o[property.name] = intern(shapeOf(checker.getTypeOfSymbolAtLocation(property, source), depth + 1, next));
        }
        void name;
        return { o };
    }

    const docOf = (symbol) => ts.displayPartsToString(symbol.getDocumentationComment(checker)).split("\n")[0].trim();

    /** Parameters of every overload, merged position by position. */
    function callable(signatures, displayName) {
        const p = [];
        let rest;
        let r = {};
        const sig = [];
        for (const signature of signatures) {
            signature.getParameters().forEach((parameter, index) => {
                const declaration = parameter.valueDeclaration;
                const type = checker.getTypeOfSymbolAtLocation(parameter, source);
                if (declaration && ts.isParameter(declaration) && declaration.dotDotDotToken) {
                    const element = checker.isArrayType(type) ? checker.getTypeArguments(type)[0] : type;
                    rest = { at: Math.min(rest?.at ?? index, index), s: intern(rest ? mergeShapes(shapes[rest.s], shapeOf(element)) : shapeOf(element)) };
                    return;
                }
                p[index] = p[index] === undefined ? shapeOf(type) : mergeShapes(p[index], shapeOf(type));
            });
            r = mergeShapes(r, shapeOf(signature.getReturnType()));
            const text = checker.signatureToString(signature, undefined, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.WriteArrowStyleSignature);
            sig.push(`${displayName}${text.replace(/ => /, ": ").replace(/^\(/, "(")}`.slice(0, SIGNATURE_LIMIT));
        }
        const out = { p: Array.from(p, (shape) => intern(shape ?? { x: 1 })), r: intern(r), sig: sig.slice(0, 4) };
        if (rest) out.rest = rest;
        return out;
    }

    /** Methods and readable properties of an object type. */
    function members(type, { skip = [], skipBuiltIn = false } = {}) {
        const m = {};
        const g = {};
        for (const property of type.getProperties()) {
            if (property.name.startsWith("_") || property.name.startsWith("#") || skip.includes(property.name)) continue;
            // Members that JavaScript itself supplies (Error.captureStackTrace, ...) are not the library's.
            const declaration = property.declarations?.[0];
            if (skipBuiltIn && declaration && program.isSourceFileDefaultLibrary(declaration.getSourceFile())) continue;
            const propertyType = checker.getTypeOfSymbolAtLocation(property, source);
            const calls = propertyType.getCallSignatures();
            if (calls.length) {
                m[property.name] = callable(calls, property.name);
                const doc = docOf(property);
                if (doc) m[property.name].doc = doc;
            } else {
                g[property.name] = intern(shapeOf(propertyType));
            }
        }
        return { m, g };
    }

    const functions = {};
    const classes = {};
    const consts = {};
    for (const exported of checker.getExportsOfModule(moduleSymbol)) {
        const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
        if (!(symbol.flags & ts.SymbolFlags.Value)) continue;
        const name = exported.name;
        const type = checker.getTypeOfSymbolAtLocation(symbol, source);
        const constructs = type.getConstructSignatures();
        const calls = type.getCallSignatures();
        const doc = docOf(symbol);
        if (constructs.length) {
            const instance = constructs[0].getReturnType();
            const className = instance.symbol?.name ?? name;
            if (!seenTypes.has(className)) { seenTypes.add(className); pendingTypes.push([className, instance]); }
            const entry = { ctor: callable(constructs, name), type: className, statics: members(type, { skip: ["prototype"], skipBuiltIn: true }) };
            if (doc) entry.doc = doc;
            classes[name] = entry;
        } else if (calls.length) {
            functions[name] = callable(calls, name);
            if (doc) functions[name].doc = doc;
        } else {
            consts[name] = { r: intern(shapeOf(type)) };
            if (doc) consts[name].doc = doc;
        }
    }
    while (pendingTypes.length) {
        const [name, type] = pendingTypes.shift();
        types[name] = members(type);
    }
    return { library, functions, classes, consts, types, shapes };
}

async function pluginSource(entry, manifest) {
    // The names come from the bridge itself, so the header cannot drift from what is mounted.
    const library = await import(entry.module ?? `ratmath/${entry.name}`);
    const { helpers } = new LibraryBridge({ name: entry.name, library, manifest }).helpers();
    const names = new Set([...helpers.values()].map((helper) => helper.name));
    for (const name of curated[entry.name]?.helpers?.keys() ?? []) {
        if (helpers.has(name.toUpperCase())) names.add(`${helpers.get(name.toUpperCase()).name}Raw`);
        names.delete(helpers.get(name.toUpperCase())?.name);
        names.add(name);
    }
    names.add("Help");
    const exports = [...names].sort();
    const aliases = entry.aliases.length ? `aliases: [${entry.aliases.join(", ")}]\n` : "";
    return `/**
id: ratmath-${entry.name}
description: ${entry.summary}, from ${entry.module ?? `@ratmath/${entry.name}`}.
kind: host
mount: ${entry.mount}
${aliases}exports: [${exports.join(", ")}]
groups: [${entry.groups.join(", ")}]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "${entry.module ?? `ratmath/${entry.name}`}";
import manifest from "../../src/manifest/${entry.name}.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "${entry.name}", library, manifest, curated: curated.${entry.name} });
`;
}

let total = 0;
for (const entry of LIBRARIES) {
    const manifest = manifestFor(entry);
    const text = JSON.stringify(manifest);
    writeFileSync(join(root, "src", "manifest", `${entry.name}.json`), text + "\n");
    mkdirSync(join(root, "plugins", entry.name), { recursive: true });
    writeFileSync(join(root, "plugins", entry.name, `${entry.name}.plugin.rix.js`), await pluginSource(entry, manifest));
    total += text.length;
    console.log(`${entry.name}: ${Object.keys(manifest.functions).length} functions, ${Object.keys(manifest.classes).length} classes, ${Object.keys(manifest.consts).length} values, ${Object.keys(manifest.types).length} object types, ${manifest.shapes.length} shapes, ${(text.length / 1024).toFixed(0)} kB`);
}
console.log(`total ${(total / 1024).toFixed(0)} kB`);
