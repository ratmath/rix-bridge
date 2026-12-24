/**
 * @ratmath/rix-bridge: the host plugin that lets RiX programs use the ratmath
 * JavaScript libraries, the RatMath Shelf. RiX itself depends only on
 * @ratmath/core; a host that wants the libraries registers this plugin with
 * its plugin catalog.
 *
 *   rix --ratmath program.rix                 // the CLI registers and loads it
 *
 *   import { registerRatmathBridge } from "@ratmath/rix-bridge";
 *   registerRatmathBridge(catalog);           // then .Plugin.Load("ratmath-shelf")
 *
 * Loading the plugin loads no library: `.shelf.linalg.Det(A)` loads linalg the
 * first time it runs. A browser host uses "@ratmath/rix-bridge/browser".
 */

import { readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { install, metadata } from "./plugins/shelf/shelf.plugin.rix.js";

export { toRix, fromRix } from "./src/convert.js";
export { LibraryBridge, buildLibrary, hostOf } from "./src/library.js";
export { preloadShelf, shelfLibrariesIn, loadedShelfLibraries } from "./src/shelf.js";
export { LIBRARIES } from "./src/libraries.js";
export { install, metadata };

const file = fileURLToPath(new URL("./plugins/shelf/shelf.plugin.rix.js", import.meta.url));

/** The bridge plugin: its source file and its installer. */
export const bridgePlugins = Object.freeze([Object.freeze({ id: metadata.id, file, install })]);

/**
 * Add the bridge plugin to a RiX PluginCatalog and approve its installer.
 * Returns the plugin ids, so a host can load them.
 */
export function registerRatmathBridge(catalog) {
    // Values crossing this boundary use instanceof. Even equal versions
    // from two physical installations have incompatible constructors.
    const local = createRequire(import.meta.url);
    const core = realpathSync(local.resolve("@ratmath/core"));
    for (const name of ["ratmath", "@ratmath/rix"]) {
        let entry;
        try { entry = local.resolve(name); } catch (error) {
            if (name === "@ratmath/rix" && error.code === "MODULE_NOT_FOUND") continue;
            throw error;
        }
        const other = realpathSync(createRequire(entry).resolve("@ratmath/core"));
        if (other !== core) throw new Error(`${name} resolves a second @ratmath/core. Share one Core installation with @ratmath/rix-bridge.`);
    }
    // A host that scanned this package's folder already knows the plugin.
    const known = catalog.list().some((entry) => entry.id === metadata.id);
    if (!known) catalog.addMetadata(metadata, { sourcePath: file, source: readFileSync(file, "utf8"), kind: "host" });
    catalog.registerInstaller(metadata.id, install);
    return [metadata.id];
}

/** The hook `rix --ratmath` calls: register the plugin and name it for loading. */
export const registerRixPlugins = registerRatmathBridge;
