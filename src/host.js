/**
 * Shared pieces for the bridge's host plugins: a RiX host collection built
 * from a table of helpers, option maps, and a value tag that RiX prints with
 * .Type.
 */

import { Integer } from "@ratmath/core";
import { fromRix, rixString } from "./convert.js";

/** A RiX map {= digits=10 } as a library's camelCase options, whole numbers as JS numbers. */
export function options(value, names = []) {
    if (!value || value.type !== "map") return {};
    const out = {};
    for (const [key, entry] of value.entries) {
        const name = names.find((n) => n.toLowerCase() === String(key).toLowerCase()) ?? key;
        const v = fromRix(entry);
        out[name] = v && typeof v === "object" && "numerator" in v && v.denominator === 1n ? Number(v.numerator) : v;
    }
    return out;
}

/** The host collection RiX calls as .mount.Name(...): a map whose extension holds the methods. */
export function hostCollection(helpers) {
    const entries = new Map();
    const extension = new Map([["immutable", new Integer(1n)]]);
    for (const [name, helper] of helpers) {
        entries.set(name, helper);
        extension.set(name.toUpperCase(), {
            type: "method_builtin",
            name,
            impl: (args) => helper(args.slice(1)),
        });
    }
    return { type: "map", entries, _ext: extension };
}

/** An installer that mounts a helper table under the plugin's mount. */
export function collectionInstaller(helpers, { setup } = {}) {
    return function install({ systemContext, registry, metadata = {}, options: pluginOptions = {} }) {
        setup?.({ systemContext, registry });
        const collection = hostCollection(helpers);
        systemContext.registerHostValue(pluginOptions.as || metadata.mount, collection, {
            doc: metadata.description || "",
            groups: metadata.groups || [],
            pluginId: metadata.id,
        });
        return collection;
    };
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
