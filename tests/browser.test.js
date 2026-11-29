import { describe, expect, test } from "bun:test";
import { Context, PluginCatalog, createDefaultRegistry, createDefaultSystemContext, formatValue, parseAndEvaluate } from "@ratmath/rix";
import { metadata, prepareShelf } from "../browser.js";

describe("prepareShelf: a browser host that registers the Shelf late", () => {
    test("registers once, loads what the source names, then the plugin runs", async () => {
        const catalog = new PluginCatalog();
        const options = {
            context: new Context(),
            registry: createDefaultRegistry(),
            systemContext: createDefaultSystemContext({ pluginCatalog: catalog }),
        };
        expect(formatValue(parseAndEvaluate("1/2 + 1/3", options))).toBe("5/6");
        expect(catalog.list().some((entry) => entry.id === metadata.id)).toBe(false);
        const source = ".shelf.linalg.Det([[1, 2], [3, 4]])";
        expect(await prepareShelf(catalog, source)).toBe(metadata.id);
        expect(await prepareShelf(catalog, source)).toBe(metadata.id);
        expect(catalog.list().filter((entry) => entry.id === metadata.id).length).toBe(1);
        parseAndEvaluate('.Plugin.Load("ratmath-shelf")', options);
        expect(formatValue(parseAndEvaluate(source, options))).toBe("-2");
    });
});
