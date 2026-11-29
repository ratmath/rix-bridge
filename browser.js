/**
 * @ratmath/rix-bridge for a browser host: nothing here touches the file system.
 *
 *   import { registerShelf, preloadShelf, shelfLibrariesIn } from "@ratmath/rix-bridge/browser";
 *   registerShelf(catalog);                           // the plugin is known, nothing is loaded
 *   await preloadShelf(shelfLibrariesIn(source));     // before each evaluation: only what the source names
 *
 *   await prepareShelf(catalog, source);              // both steps, for a host that registers late
 *
 * A program loads the plugin itself with .Plugin.Load("ratmath-shelf").
 */

import { install, metadata } from "./plugins/shelf/shelf.plugin.rix.js";
import { preloadShelf, shelfLibrariesIn } from "./src/shelf.js";

export { install, metadata };
export { preloadShelf, shelfLibrariesIn, loadedShelfLibraries } from "./src/shelf.js";
export { LIBRARIES } from "./src/libraries.js";

/** Add the Shelf plugin to a RiX PluginCatalog and approve its installer. Returns its id. */
export function registerShelf(catalog) {
    const known = catalog.list().some((entry) => entry.id === metadata.id);
    if (!known) catalog.addMetadata(metadata, { kind: "host" });
    catalog.registerInstaller(metadata.id, install);
    return metadata.id;
}

/**
 * Everything a browser host does before it runs source that may use the
 * Shelf: make the plugin known to the catalog (once) and load the libraries
 * the source names. The host still loads the plugin, with
 * .Plugin.Load("ratmath-shelf"), the first time. Resolves to the plugin id.
 *
 * Import this package only when the source mentions the Shelf, so plain RiX
 * pages fetch none of it: /\.shelf\b|ratmath-shelf/.test(source).
 */
export async function prepareShelf(catalog, source) {
    const id = registerShelf(catalog);
    await preloadShelf(shelfLibrariesIn(source));
    return id;
}
