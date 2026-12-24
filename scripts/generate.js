/**
 * Reads each Shelf library's type declarations and writes what the bridge
 * needs at run time:
 *
 *   src/manifest/<library>.json     how each argument is passed (a JavaScript
 *                                   number, a BigInt, a Core Rational, ...),
 *                                   which object type each call returns, and
 *                                   the signature text that .Help shows
 *   src/manifest/names.json         every RiX name of every library, so RiX
 *                                   knows the names before a library is loaded
 *   src/loaders.js                  how each library is loaded on first use
 *   plugins/shelf/shelf.plugin.rix.js   the plugin header and installer
 *
 *   bun scripts/generate.js
 *
 * Run it again whenever the libraries change.
 */

import ts from "typescript";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LIBRARIES } from "../src/libraries.js";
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
        // Parent workspaces can augment globals like Error. Only use
        // declarations imported by the package and TypeScript's standard libs.
        noEmit: true, skipLibCheck: true, strict: true, types: [],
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

const moduleOf = (entry) => entry.module ?? `ratmath/${entry.name}`;
const curatedFile = (entry) => existsSync(join(root, "src", "curated", `${entry.name}.js`)) ? `./curated/${entry.name}.js` : null;

/** Every RiX name the library answers to. They come from the bridge itself, so they cannot drift from what runs. */
async function namesOf(entry, manifest) {
    const library = await import(moduleOf(entry));
    const { helpers } = new LibraryBridge({ name: entry.name, library, manifest }).helpers();
    const names = new Set([...helpers.values()].map((helper) => helper.name));
    const curated = curatedFile(entry) ? await import(`../src/${curatedFile(entry).slice(2)}`) : null;
    for (const name of curated?.HELPERS?.keys() ?? []) {
        if (helpers.has(name.toUpperCase())) names.add(`${helpers.get(name.toUpperCase()).name}Raw`);
        names.delete(helpers.get(name.toUpperCase())?.name);
        names.add(name);
    }
    names.add("Help");
    return [...names].sort();
}

/** Whether a library can hand back algebraic numbers: it is, or builds on, @ratmath/algebraic. */
function usesAlgebraic(packageName, seen = new Set()) {
    if (packageName === "@ratmath/algebraic") return true;
    if (seen.has(packageName)) return false;
    seen.add(packageName);
    const { dependencies = {} } = JSON.parse(readFileSync(require.resolve(`${packageName}/package.json`), "utf8"));
    return Object.keys(dependencies).filter((name) => name.startsWith("@ratmath/")).some((name) => usesAlgebraic(name, seen));
}

function loadersSource() {
    const blocks = LIBRARIES.map((entry) => {
        const algebraic = usesAlgebraic(entry.types?.[0] ?? `@ratmath/${entry.name}`);
        const curated = curatedFile(entry);
        const manifest = `./manifest/${entry.name}.json`;
        return `    ${entry.name}: {
        async load() {
            ${algebraic ? 'await import("./algebraic-value.js");\n            ' : ""}return {
                library: await import("${moduleOf(entry)}"),
                manifest: (await import("${manifest}", { with: { type: "json" } })).default,
                curated: ${curated ? `await import("${curated}")` : "null"},
            };
        },
        loadNow(require) {
            ${algebraic ? 'require("./algebraic-value.js");\n            ' : ""}return {
                library: require("${moduleOf(entry)}"),
                manifest: require("${manifest}"),
                curated: ${curated ? `require("${curated}")` : "null"},
            };
        },
    },`;
    });
    return `// Written by scripts/generate.js.
//
// How each Shelf library is loaded the first time RiX calls into it. Each
// import is written out in full so that a bundler can split the libraries into
// separate files. \`load\` is for hosts that can wait (a browser, before a cell
// runs); \`loadNow\` is for Node and Bun, which can load in the middle of a call.

export const LOADERS = {
${blocks.join("\n")}
};
`;
}

function pluginSource() {
    const metadata = {
        id: "ratmath-shelf",
        description: "The RatMath Shelf: every ratmath library, each loaded when first used (.shelf.linalg, .shelf.stats, ...).",
        kind: "host",
        mount: "shelf",
        exports: [...LIBRARIES.map((entry) => entry.name), "Help", "Load", "Loaded"],
        groups: ["RatMath", "Exact"],
        requires: ["rix.float@2"],
        permissions: [],
        deterministic: true,
        defaultEnabled: false,
    };
    const yaml = Object.entries(metadata).map(([key, value]) => `${key}: ${Array.isArray(value) ? `[${value.join(", ")}]` : value}`).join("\n");
    return `/**
${yaml}
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

export { install } from "../../src/shelf.js";

/** The header above, for hosts that register the plugin without reading this file as text. */
export const metadata = ${JSON.stringify(metadata, null, 4)};
`;
}

let total = 0;
const names = {};
for (const entry of LIBRARIES) {
    const manifest = manifestFor(entry);
    const text = JSON.stringify(manifest);
    writeFileSync(join(root, "src", "manifest", `${entry.name}.json`), text + "\n");
    names[entry.name] = await namesOf(entry, manifest);
    total += text.length;
    console.log(`${entry.name}: ${names[entry.name].length} RiX names, ${Object.keys(manifest.functions).length} functions, ${Object.keys(manifest.classes).length} classes, ${Object.keys(manifest.consts).length} values, ${Object.keys(manifest.types).length} object types, ${manifest.shapes.length} shapes, ${(text.length / 1024).toFixed(0)} kB`);
}
writeFileSync(join(root, "src", "manifest", "names.json"), JSON.stringify(names) + "\n");
writeFileSync(join(root, "src", "loaders.js"), loadersSource());
mkdirSync(join(root, "plugins", "shelf"), { recursive: true });
writeFileSync(join(root, "plugins", "shelf", "shelf.plugin.rix.js"), pluginSource());
console.log(`total ${(total / 1024).toFixed(0)} kB of manifests, ${(JSON.stringify(names).length / 1024).toFixed(0)} kB of names`);
