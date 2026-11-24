/**
id: ratmath-graphics
description: Certified plots, shaded regions and implicit curves from @ratmath/graphics, as SVG, TikZ or text.
kind: host
mount: graphics
exports: [Plot, Region, Curve]
groups: [Graphics, Certified]
permissions: []
deterministic: true
defaultEnabled: false
**/

import * as G from "@ratmath/graphics";
import { intervalArg, rixString } from "../../src/convert.js";
import { collectionInstaller, options } from "../../src/host.js";

const OPTION_NAMES = ["width", "height", "format", "cols", "mode", "quick", "axes", "standalone", "color"];
const SCENE_KEYS = new Set(OPTION_NAMES.map((n) => n.toLowerCase()));

/** Formula text from a string, an .analytic.Fn handle, or a sequence of either. */
function formulas(value, who) {
    const list = value?.type === "sequence" ? value.values : [value];
    return list.map((item) => {
        if (item?.type === "string") return item.value;
        if (item?.__ratmathAnalytic) return String(item.__ratmathAnalytic);
        throw new Error(`${who} expects formula text such as "sin(x)", a handle from .analytic.Fn, or a list of them`);
    });
}

const text = (value, who) => {
    if (value?.type !== "string") throw new Error(`${who} expects text such as "x + 2y < 3"`);
    return value.value;
};

const asString = (q) => `${q.numerator}/${q.denominator}`;

/** Viewport from x and y ranges (RiX intervals) and the options map. */
function viewOf(xr, yr, opts, who) {
    const x = intervalArg(xr, who);
    const y = yr ? intervalArg(yr, who) : x;
    return G.viewport({
        x: [asString(x.low), asString(x.high)],
        y: [asString(y.low), asString(y.high)],
        width: opts.width ?? 480,
        height: opts.height ?? 320,
    });
}

/** Split an options map into scene options and formula parameters ({= a=2 }). */
function split(o) {
    const all = options(o, OPTION_NAMES);
    const scene = {};
    const params = {};
    for (const [key, value] of Object.entries(all)) {
        if (SCENE_KEYS.has(key.toLowerCase())) scene[key] = value;
        else params[key] = value && typeof value === "object" && "numerator" in value ? asString(value) : value;
    }
    return { scene, params };
}

/** Certified frame by default; the float sketch with {= quick=1 }. */
const frameOf = (job, scene) => (scene.quick ? job.quick.value : job.exact());

function render(vp, layers, scene) {
    const axes = scene.axes === undefined ? true : Boolean(scene.axes);
    switch (String(scene.format ?? "svg").toLowerCase()) {
        case "svg": return rixString(G.sceneSVG(vp, layers, { axes }));
        case "ascii": case "text": return rixString(G.sceneASCII(vp, layers, { axes, cols: scene.cols ?? 72, mode: scene.mode ?? "ascii" }));
        case "tikz": return rixString(G.sceneTikZ(vp, layers, { axes, standalone: Boolean(scene.standalone) }));
        case "pgfplots": return rixString(G.scenePGFPlots(vp, layers, { axes, standalone: Boolean(scene.standalone) }));
        default: throw new Error(`.graphics: format must be "svg", "ascii", "tikz" or "pgfplots", not "${scene.format}"`);
    }
}

export const HELPERS = new Map([
    // .graphics.Plot("sin(x)", -4:4, -2:2, {= format="ascii" })
    ["Plot", ([f, xr, yr, o]) => {
        if (yr?.type === "map" && o === undefined) [yr, o] = [undefined, yr];
        const { scene, params } = split(o);
        const vp = viewOf(xr, yr, scene, ".graphics.Plot");
        const layers = formulas(f, ".graphics.Plot").map((source) => frameOf(G.graph(source, params, vp), scene));
        return render(vp, layers, scene);
    }],
    // .graphics.Region("x + 2y < 3 && 0 <= x", -1:4, -1:3)
    ["Region", ([c, xr, yr, o]) => {
        const { scene, params } = split(o);
        const vp = viewOf(xr, yr, scene, ".graphics.Region");
        return render(vp, [frameOf(G.region(text(c, ".graphics.Region"), params, vp), scene)], scene);
    }],
    // .graphics.Curve("x^2 + y^2 = 4", -3:3, -3:3)
    ["Curve", ([c, xr, yr, o]) => {
        const { scene, params } = split(o);
        const vp = viewOf(xr, yr, scene, ".graphics.Curve");
        return render(vp, [frameOf(G.implicit(text(c, ".graphics.Curve"), params, vp), scene)], scene);
    }],
]);

export const install = collectionInstaller(HELPERS);
