// Written by scripts/generate.js.
//
// How each Shelf library is loaded the first time RiX calls into it. Each
// import is written out in full so that a bundler can split the libraries into
// separate files. `load` is for hosts that can wait (a browser, before a cell
// runs); `loadNow` is for Node and Bun, which can load in the middle of a call.

export const LOADERS = {
    algebraic: {
        async load() {
            await import("./algebraic-value.js");
            return {
                library: await import("ratmath/algebraic"),
                manifest: (await import("./manifest/algebraic.json", { with: { type: "json" } })).default,
                curated: await import("./curated/algebraic.js"),
            };
        },
        loadNow(require) {
            require("./algebraic-value.js");
            return {
                library: require("ratmath/algebraic"),
                manifest: require("./manifest/algebraic.json"),
                curated: require("./curated/algebraic.js"),
            };
        },
    },
    analytic: {
        async load() {
            return {
                library: await import("ratmath/analytic"),
                manifest: (await import("./manifest/analytic.json", { with: { type: "json" } })).default,
                curated: await import("./curated/analytic.js"),
            };
        },
        loadNow(require) {
            return {
                library: require("ratmath/analytic"),
                manifest: require("./manifest/analytic.json"),
                curated: require("./curated/analytic.js"),
            };
        },
    },
    linalg: {
        async load() {
            await import("./algebraic-value.js");
            return {
                library: await import("ratmath/linalg"),
                manifest: (await import("./manifest/linalg.json", { with: { type: "json" } })).default,
                curated: await import("./curated/linalg.js"),
            };
        },
        loadNow(require) {
            require("./algebraic-value.js");
            return {
                library: require("ratmath/linalg"),
                manifest: require("./manifest/linalg.json"),
                curated: require("./curated/linalg.js"),
            };
        },
    },
    graphics: {
        async load() {
            await import("./algebraic-value.js");
            return {
                library: await import("ratmath/graphics"),
                manifest: (await import("./manifest/graphics.json", { with: { type: "json" } })).default,
                curated: await import("./curated/graphics.js"),
            };
        },
        loadNow(require) {
            require("./algebraic-value.js");
            return {
                library: require("ratmath/graphics"),
                manifest: require("./manifest/graphics.json"),
                curated: require("./curated/graphics.js"),
            };
        },
    },
    structures: {
        async load() {
            await import("./algebraic-value.js");
            return {
                library: await import("ratmath/structures"),
                manifest: (await import("./manifest/structures.json", { with: { type: "json" } })).default,
                curated: null,
            };
        },
        loadNow(require) {
            require("./algebraic-value.js");
            return {
                library: require("ratmath/structures"),
                manifest: require("./manifest/structures.json"),
                curated: null,
            };
        },
    },
    symbolic: {
        async load() {
            await import("./algebraic-value.js");
            return {
                library: await import("ratmath/symbolic"),
                manifest: (await import("./manifest/symbolic.json", { with: { type: "json" } })).default,
                curated: null,
            };
        },
        loadNow(require) {
            require("./algebraic-value.js");
            return {
                library: require("ratmath/symbolic"),
                manifest: require("./manifest/symbolic.json"),
                curated: null,
            };
        },
    },
    complex: {
        async load() {
            return {
                library: await import("ratmath/complex"),
                manifest: (await import("./manifest/complex.json", { with: { type: "json" } })).default,
                curated: null,
            };
        },
        loadNow(require) {
            return {
                library: require("ratmath/complex"),
                manifest: require("./manifest/complex.json"),
                curated: null,
            };
        },
    },
    cayley: {
        async load() {
            return {
                library: await import("@ratmath/complex/cayley"),
                manifest: (await import("./manifest/cayley.json", { with: { type: "json" } })).default,
                curated: null,
            };
        },
        loadNow(require) {
            return {
                library: require("@ratmath/complex/cayley"),
                manifest: require("./manifest/cayley.json"),
                curated: null,
            };
        },
    },
    discrete: {
        async load() {
            await import("./algebraic-value.js");
            return {
                library: await import("ratmath/discrete"),
                manifest: (await import("./manifest/discrete.json", { with: { type: "json" } })).default,
                curated: null,
            };
        },
        loadNow(require) {
            require("./algebraic-value.js");
            return {
                library: require("ratmath/discrete"),
                manifest: require("./manifest/discrete.json"),
                curated: null,
            };
        },
    },
    stats: {
        async load() {
            await import("./algebraic-value.js");
            return {
                library: await import("ratmath/stats"),
                manifest: (await import("./manifest/stats.json", { with: { type: "json" } })).default,
                curated: null,
            };
        },
        loadNow(require) {
            require("./algebraic-value.js");
            return {
                library: require("ratmath/stats"),
                manifest: require("./manifest/stats.json"),
                curated: null,
            };
        },
    },
    numtheory: {
        async load() {
            await import("./algebraic-value.js");
            return {
                library: await import("ratmath/numtheory"),
                manifest: (await import("./manifest/numtheory.json", { with: { type: "json" } })).default,
                curated: null,
            };
        },
        loadNow(require) {
            require("./algebraic-value.js");
            return {
                library: require("ratmath/numtheory"),
                manifest: require("./manifest/numtheory.json"),
                curated: null,
            };
        },
    },
    logic: {
        async load() {
            return {
                library: await import("ratmath/logic"),
                manifest: (await import("./manifest/logic.json", { with: { type: "json" } })).default,
                curated: null,
            };
        },
        loadNow(require) {
            return {
                library: require("ratmath/logic"),
                manifest: require("./manifest/logic.json"),
                curated: null,
            };
        },
    },
    chaos: {
        async load() {
            await import("./algebraic-value.js");
            return {
                library: await import("ratmath/chaos"),
                manifest: (await import("./manifest/chaos.json", { with: { type: "json" } })).default,
                curated: null,
            };
        },
        loadNow(require) {
            require("./algebraic-value.js");
            return {
                library: require("ratmath/chaos"),
                manifest: require("./manifest/chaos.json"),
                curated: null,
            };
        },
    },
    geo: {
        async load() {
            await import("./algebraic-value.js");
            return {
                library: await import("ratmath/geo"),
                manifest: (await import("./manifest/geo.json", { with: { type: "json" } })).default,
                curated: null,
            };
        },
        loadNow(require) {
            require("./algebraic-value.js");
            return {
                library: require("ratmath/geo"),
                manifest: require("./manifest/geo.json"),
                curated: null,
            };
        },
    },
    finance: {
        async load() {
            await import("./algebraic-value.js");
            return {
                library: await import("ratmath/finance"),
                manifest: (await import("./manifest/finance.json", { with: { type: "json" } })).default,
                curated: null,
            };
        },
        loadNow(require) {
            require("./algebraic-value.js");
            return {
                library: require("ratmath/finance"),
                manifest: require("./manifest/finance.json"),
                curated: null,
            };
        },
    },
};
