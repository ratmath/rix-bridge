/**
 * @ratmath/rix-bridge for a browser host: nothing here touches the file system.
 *
 *   import { registerShelf, preloadShelf, shelfLibrariesIn } from "@ratmath/rix-bridge/browser";
 *   registerShelf(catalog);                           // the plugin is known, nothing is loaded
 *   await preloadShelf(shelfLibrariesIn(source));     // before each evaluation: only what the source names
 *
 * A program loads the plugin itself with .Plugin.Load("ratmath-shelf").
 */

import { install, metadata } from "./plugins/shelf/shelf.plugin.rix.js";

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
