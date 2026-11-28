/**
id: ratmath-cayley
description: Exact quaternions, octonions, Cayley–Dickson algebras, rotations and Hurwitz integers, from @ratmath/complex/cayley.
kind: host
mount: shelfCayley
exports: [CayleyDickson, CayleyDicksonClass, FourSquares, FourSquaresCount, FromAxis, FromRotationMatrix, Help, Hurwitz, HurwitzClass, HurwitzFrom, HurwitzGcd, HurwitzUnits, Hyper, Interpolate, Octonion, Octonions, Primitive, QQ, Quaternion, QuaternionOfNorm, Quaternions, Rotate, RotationMatrix, RotationOf, Sedenions]
groups: [Complex, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "@ratmath/complex/cayley";
import manifest from "../../src/manifest/cayley.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "cayley", library, manifest, curated: curated.cayley });
