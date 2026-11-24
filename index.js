/**
 * @ratmath/rix-bridge: host plugins that let RiX programs use the ratmath
 * JavaScript libraries. RiX itself depends only on @ratmath/core; a host that
 * wants the libraries registers these plugins with its plugin catalog.
 *
 *   import { registerRatmathBridge } from "@ratmath/rix-bridge";
 *   registerRatmathBridge(catalog);          // then .Plugin.Load("ratmath-analytic")
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readPluginHeader } from "@ratmath/rix";
import { install as installAnalytic } from "./plugins/analytic/analytic.plugin.rix.js";

export { toRix, fromRix } from "./src/convert.js";

const here = (relative) => fileURLToPath(new URL(relative, import.meta.url));

/** Every bridge plugin: its source file and its installer. */
export const bridgePlugins = Object.freeze([
    { file: here("./plugins/analytic/analytic.plugin.rix.js"), install: installAnalytic },
]);

/** Add the bridge plugins to a RiX PluginCatalog and approve their installers. */
export function registerRatmathBridge(catalog) {
    for (const plugin of bridgePlugins) {
        const source = readFileSync(plugin.file, "utf8");
        const header = readPluginHeader(source, plugin.file);
        // A host that scanned this package's folder already knows the plugin.
        const known = catalog.list().some((entry) => entry.id === header.id);
        if (!known) catalog.addMetadata(header, { sourcePath: plugin.file, source, kind: "host" });
        catalog.registerInstaller(header.id, plugin.install);
    }
    return catalog;
}

/** The hook `rix --host-module=@ratmath/rix-bridge` calls. */
export const registerRixPlugins = registerRatmathBridge;
