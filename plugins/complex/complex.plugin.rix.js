/**
id: ratmath-complex
description: Exact complex numbers, quaternions, octonions, Möbius maps and certified complex analysis, from @ratmath/complex.
kind: host
mount: shelfComplex
exports: [Acos, Acosh, Arg, Argument, ArgumentPrinciple, Asin, Asinh, Atan, Atanh, Branched, CQ, CTM, CTMConstant, CTMZ, CauchyRiemann, Cayley, Chordal2, Circle, CircleThrough, Complex, ComplexClass, ComplexError, ComplexFrom, ComplexI, ComplexONE, ComplexParse, ComplexZERO, Concyclic, ContinueAlong, Contour, ContourArc, ContourCircle, ContourFrom, ContourIntegral, ContourPath, ContourPolygon, ContourRectangle, Cos, Cosh, CountZeros, CrossRatio, Disc, DiscAutomorphism, DiscClass, DiscFrom, ExactTurn, Exp, FromPolar, FromSphere, GCircle, Gamma, GridImage, HalfPlaneToDisc, Help, Infinity, IsInfinity, Joukowski, Laurent, LineThrough, Log, LogGamma, Mobius, MobiusClass, MobiusFrom, Modulus, Plan, Polar, Pow, RealLineIntegral, Rect, RectClass, RectFrom, RectHull, Refined, Regions, Residue, ResidueSum, Rgamma, Root, Roots, RootsOfUnity, SampleGrid, Sin, Singularities, Sinh, Sqrt, Tan, Tanh, TaylorModel, ToSphere, TrigIntegral, Winding, Zeros, Zeta, ZetaTimesSMinus1, ZetaZeros]
groups: [Complex, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/complex";
import manifest from "../../src/manifest/complex.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "complex", library, manifest, curated: curated.complex });
