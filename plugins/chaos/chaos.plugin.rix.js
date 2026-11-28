/**
id: ratmath-chaos
description: Exact orbits, proven periodic points, fractals, cellular automata and L-systems, from @ratmath/chaos.
kind: host
mount: shelfChaos
aliases: [chaos]
exports: [Affine, AffineSimilarity, Attractors, BifurcationDiagram, BifurcationPoint, BoxCounting, Cantor, CatMap, ChaosError, DigitCantor, Doubling, Elementary, ElementaryClass, Flow, FlowClass, Help, Henon, Horseshoe, HorseshoeClass, IFS, InvariantDensity, IteratedMap, Itinerary, Julia, JuliaPoint, Kneading, LSystemClass, Life, LifeClass, Logistic, Lorenz, Lsystem, Lsystems, Lyapunov, LyapunovExponent, Mandelbrot, MandelbrotPoint, Map, Moran, NewtonBasins, Patterns, Pendulum, PeriodDoubling, PeriodicWindow, PixelGrid, Plan, PlaneMap, PlaneMapClass, Q3, Quadratic, Rossler, Seeded, Sensitivity, Sharkovskii, ShowRows, StandardMap, Superstable, Tent, TorusMap, TorusMapClass, VanDerPol]
groups: [Dynamics, Certified]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/chaos";
import manifest from "../../src/manifest/chaos.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "chaos", library, manifest, curated: curated.chaos });
