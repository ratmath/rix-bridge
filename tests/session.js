import { Context, PluginCatalog, createDefaultRegistry, createDefaultSystemContext, formatValue, parseAndEvaluate } from "@ratmath/rix";
import { registerRatmathBridge } from "../index.js";

/** A RiX session with every bridge plugin loaded; returns code -> formatted result. */
export function session() {
    const catalog = new PluginCatalog();
    const ids = registerRatmathBridge(catalog);
    const options = {
        context: new Context(),
        registry: createDefaultRegistry(),
        systemContext: createDefaultSystemContext({ pluginCatalog: catalog }),
    };
    parseAndEvaluate(ids.map((id) => `.Plugin.Load("${id}");`).join(" "), options);
    const rix = (code) => formatValue(parseAndEvaluate(code, options));
    rix.raw = (code) => parseAndEvaluate(code, options);
    return rix;
}
