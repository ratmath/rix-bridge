/**
 * The one RiX mount for the whole Shelf: `.shelf.linalg.Det(A)`,
 * `.shelf.stats.Mean(X)`, ...
 *
 * Installing the plugin loads no library. Each collection knows the names of
 * its calls (src/manifest/names.json), which is what RiX's parser needs, and
 * a library is loaded the first time one of its calls runs. Node and Bun load
 * it there and then. A browser cannot load in the middle of a calculation, so
 * a browser host awaits `preloadShelf(shelfLibrariesIn(source))` before it
 * evaluates a cell.
 */

import { Integer } from "@ratmath/core";
import { LIBRARIES } from "./libraries.js";
import { LOADERS } from "./loaders.js";
import { buildLibrary } from "./library.js";
import { enter, support } from "./support.js";
import names from "./manifest/names.json" with { type: "json" };

const text = (value) => ({ type: "string", value: String(value) });
const sequence = (values) => ({ type: "sequence", values });
const ONE = new Integer(1n);
const method = (name, impl) => ({ type: "method_builtin", name, impl });

/** The modules of each library that has been loaded, shared by every RiX session in the process. */
const modules = new Map();
let syncRequire;

function requireHere() {
    if (syncRequire === undefined) {
        try {
            syncRequire = globalThis.process?.getBuiltinModule?.("node:module")?.createRequire(import.meta.url) ?? null;
        } catch {
            syncRequire = null;
        }
    }
    return syncRequire;
}

function known(name) {
    const entry = LIBRARIES.find((library) => library.name === String(name).toLowerCase());
    if (!entry) throw new Error(`The Shelf has no library ${name}; it has ${LIBRARIES.map((library) => library.name).join(", ")}`);
    return entry.name;
}

function modulesOf(name) {
    if (!modules.has(name)) {
        const require = requireHere();
        if (!require) {
            throw new Error(`.shelf.${name} is not loaded, and this host cannot load a library in the middle of a calculation; the host should await preloadShelf(["${name}"]) first`);
        }
        modules.set(name, LOADERS[name].loadNow(require));
    }
    return modules.get(name);
}

/** The Shelf libraries a piece of RiX source names, as `.shelf.<library>`. */
export function shelfLibrariesIn(source, mount = "shelf") {
    const found = new Set();
    const pattern = new RegExp(`\\.${mount}\\s*\\.\\s*([A-Za-z]+)`, "g");
    for (const match of String(source).matchAll(pattern)) {
        const name = match[1].toLowerCase();
        if (LOADERS[name]) found.add(name);
    }
    // `L := .shelf.linalg` reaches a library through a variable; `.shelf.Load("linalg")` by name.
    for (const match of String(source).matchAll(/\.Load\s*\(([^)]*)\)/g)) {
        for (const quoted of match[1].matchAll(/"([A-Za-z]+)"/g)) if (LOADERS[quoted[1].toLowerCase()]) found.add(quoted[1].toLowerCase());
    }
    return [...found];
}

/** Load libraries ahead of use, for hosts that cannot load during a calculation. Resolves to the loaded names. */
export async function preloadShelf(which = LIBRARIES.map((library) => library.name)) {
    for (const name of [which].flat().map(known)) {
        if (!modules.has(name)) modules.set(name, await LOADERS[name].load());
    }
    return loadedShelfLibraries();
}

/** The libraries loaded so far. */
export function loadedShelfLibraries() {
    return LIBRARIES.map((library) => library.name).filter((name) => modules.has(name));
}

function floatCall(systemContext) {
    const entry = systemContext?.get?.("float");
    const value = entry && Object.prototype.hasOwnProperty.call(entry, "value") ? entry.value : entry;
    const call = value?._ext instanceof Map ? value._ext.get("BINARY64") : null;
    return typeof call?.impl === "function" ? call.impl : null;
}

export function install({ systemContext, registry, metadata = {}, options: pluginOptions = {} }) {
    support.binary64 = floatCall(systemContext);
    const built = new Map();
    const tableOf = (name) => {
        if (!built.has(name)) {
            const { library, manifest, curated } = modulesOf(name);
            built.set(name, buildLibrary({
                name, library, manifest, systemContext, registry,
                curated: curated ? { helpers: curated.HELPERS, setup: curated.setup, help: curated.HELP, hooks: curated.HOOKS } : {},
            }));
        }
        return built.get(name);
    };

    const shelf = new Map([["immutable", ONE]]);
    for (const entry of LIBRARIES) {
        const { name } = entry;
        const extension = new Map([["immutable", ONE]]);
        for (const rixName of names[name]) {
            const key = rixName.toUpperCase();
            extension.set(key, method(rixName, (args, context, evaluate, invoke) => {
                enter(context, evaluate);
                const call = tableOf(name).calls.get(key);
                if (!call) throw new Error(`.shelf.${name}.${rixName} is listed but the library does not have it; run bun run generate in rix-bridge`);
                return call.impl(args, context, evaluate, invoke);
            }));
        }
        extension.set("HELP", method("Help", (args) => {
            if (args[1]?.type !== "string") return sequence(names[name].map(text));
            return text(tableOf(name).help(args[1].value));
        }));
        // The library's name is the member's key as written: RiX reads a lowercase member as a value.
        shelf.set(name, {
            type: "map",
            entries: new Map([["library", text(entry.module ?? `@ratmath/${name}`)], ["about", text(entry.summary)]]),
            _ext: extension,
        });
    }
    const loaded = () => sequence(LIBRARIES.map((entry) => entry.name).filter((name) => built.has(name)).map(text));
    shelf.set("HELP", method("Help", () => ({ type: "map", entries: new Map(LIBRARIES.map((entry) => [entry.name, text(entry.summary)])) })));
    shelf.set("LOADED", method("Loaded", loaded));
    shelf.set("LOAD", method("Load", (args) => {
        for (const arg of args.slice(1)) {
            for (const item of arg?.type === "sequence" ? arg.values : [arg]) tableOf(known(item?.value ?? item));
        }
        return loaded();
    }));

    const collection = {
        type: "map",
        entries: new Map(LIBRARIES.map((entry) => [entry.name, text(entry.summary)])),
        _ext: shelf,
    };
    systemContext.registerHostValue(pluginOptions.as || metadata.mount || "shelf", collection, {
        doc: metadata.description || "",
        groups: metadata.groups || [],
        pluginId: metadata.id,
    });
    return collection;
}
