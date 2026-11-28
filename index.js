/**
 * @ratmath/rix-bridge: host plugins that let RiX programs use the ratmath
 * JavaScript libraries. RiX itself depends only on @ratmath/core; a host that
 * wants the libraries registers these plugins with its plugin catalog.
 *
 *   rix --ratmath program.rix                 // the CLI registers and loads them all
 *
 *   import { registerRatmathBridge } from "@ratmath/rix-bridge";
 *   registerRatmathBridge(catalog);           // then .Plugin.Load("ratmath-analytic"), ...
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readPluginHeader } from "@ratmath/rix";
import { install as algebraic } from "./plugins/algebraic/algebraic.plugin.rix.js";
import { install as analytic } from "./plugins/analytic/analytic.plugin.rix.js";
import { install as linalg } from "./plugins/linalg/linalg.plugin.rix.js";
import { install as graphics } from "./plugins/graphics/graphics.plugin.rix.js";
import { install as structures } from "./plugins/structures/structures.plugin.rix.js";
import { install as symbolic } from "./plugins/symbolic/symbolic.plugin.rix.js";
import { install as complex } from "./plugins/complex/complex.plugin.rix.js";
import { install as cayley } from "./plugins/cayley/cayley.plugin.rix.js";
import { install as discrete } from "./plugins/discrete/discrete.plugin.rix.js";
import { install as stats } from "./plugins/stats/stats.plugin.rix.js";
import { install as numtheory } from "./plugins/numtheory/numtheory.plugin.rix.js";
import { install as logic } from "./plugins/logic/logic.plugin.rix.js";
import { install as chaos } from "./plugins/chaos/chaos.plugin.rix.js";
import { install as geo } from "./plugins/geo/geo.plugin.rix.js";
import { install as finance } from "./plugins/finance/finance.plugin.rix.js";

export { toRix, fromRix } from "./src/convert.js";
export { LibraryBridge, libraryInstaller, hostOf } from "./src/library.js";

const here = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const installers = { algebraic, analytic, linalg, graphics, structures, symbolic, complex, cayley, discrete, stats, numtheory, logic, chaos, geo, finance };

/** Every bridge plugin: its library, its source file and its installer. */
export const bridgePlugins = Object.freeze(Object.entries(installers).map(([library, install]) => Object.freeze({
    library,
    file: here(`./plugins/${library}/${library}.plugin.rix.js`),
    install,
})));

/**
 * Add the bridge plugins to a RiX PluginCatalog and approve their installers.
 * Returns the plugin ids, so a host can load them all.
 */
export function registerRatmathBridge(catalog) {
    const ids = [];
    for (const plugin of bridgePlugins) {
        const source = readFileSync(plugin.file, "utf8");
        const header = readPluginHeader(source, plugin.file);
        // A host that scanned this package's folder already knows the plugin.
        const known = catalog.list().some((entry) => entry.id === header.id);
        if (!known) catalog.addMetadata(header, { sourcePath: plugin.file, source, kind: "host" });
        catalog.registerInstaller(header.id, plugin.install);
        ids.push(header.id);
    }
    return ids;
}

/** The hook `rix --ratmath` calls: register every plugin and name the ones to load. */
export const registerRixPlugins = registerRatmathBridge;
