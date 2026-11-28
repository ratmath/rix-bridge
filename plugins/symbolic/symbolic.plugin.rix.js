/**
id: ratmath-symbolic
description: Verified simplification, solving, calculus and step-by-step explanations, from @ratmath/symbolic.
kind: host
mount: shelfSymbolic
exports: [Antiderivative, Apart, Assume, Assumptions, Call, Cancel, Collect, CompleteSquare, Compose, Derivation, Differentiate, Eliminate, Equal, Evaluate, Expand, Explain, Expr, Factor, Format, Help, ImplicitDiff, Integrate, IsZero, Leibniz, Limit, LimitClass, Match, Normal, Num, Op, Parse, ParseCondition, Plan, RealSet, ReverseOrder, Rewrite, Rule, RuleClass, Rules, Simplify, Sinusoid, Solution, Solutions, Solve, SolveInequality, SolveSystem, SpotCheck, Step, Substitute, Sum, SumClass, Sym, SymbolicError, SystemSolutions, Taylor, ToTeX, Together, Tree, V, Verdict]
groups: [Symbolic, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/symbolic";
import manifest from "../../src/manifest/symbolic.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "symbolic", library, manifest, curated: curated.symbolic });
