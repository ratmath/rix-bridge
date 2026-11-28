/**
id: ratmath-shelf
description: The RatMath Shelf: every ratmath library, each loaded when first used (.shelf.linalg, .shelf.stats, ...).
kind: host
mount: shelf
exports: [algebraic, analytic, linalg, graphics, structures, symbolic, complex, cayley, discrete, stats, numtheory, logic, chaos, geo, finance, Help, Load, Loaded]
groups: [RatMath, Exact]
requires: [rix.float@2]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

export { install } from "../../src/shelf.js";

/** The header above, for hosts that register the plugin without reading this file as text. */
export const metadata = {
    "id": "ratmath-shelf",
    "description": "The RatMath Shelf: every ratmath library, each loaded when first used (.shelf.linalg, .shelf.stats, ...).",
    "kind": "host",
    "mount": "shelf",
    "exports": [
        "algebraic",
        "analytic",
        "linalg",
        "graphics",
        "structures",
        "symbolic",
        "complex",
        "cayley",
        "discrete",
        "stats",
        "numtheory",
        "logic",
        "chaos",
        "geo",
        "finance",
        "Help",
        "Load",
        "Loaded"
    ],
    "groups": [
        "RatMath",
        "Exact"
    ],
    "requires": [
        "rix.float@2"
    ],
    "permissions": [],
    "deterministic": true,
    "defaultEnabled": false
};
