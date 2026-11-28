/**
id: ratmath-algebraic
description: Exact algebraic numbers, polynomial roots and factoring, number fields, exact trigonometry, from @ratmath/algebraic.
kind: host
mount: shelfAlgebraic
aliases: [algebraic]
exports: [Abs, Add, AddRaw, AlgebraicReal, AlgebraicRealRational, CertifyComplexRoots, ChebyshevT, Compare, CompareRaw, Complex, ComplexAlgebraic, Conjugate, ContinuedFraction, Convergents, CosMinimal, CosPi, CosPiRaw, CountRealRoots, CountRoots, CycleString, CycleType, Cyclotomic, DiscreteLogMod, Discriminant, Div, DivRaw, Enclose, Equals, Extend, Factor, FactorInteger, FactorIntegerRaw, FactorModP, FactorOver, FactorRaw, FieldContaining, Format, FormatRaw, FromContinuedFraction, FromCycles, FromRational, GaloisAction, GaloisActionClass, GaloisField, GaloisGroup, Help, I, Im, Interpolate, Interval, Inv, IsComplex, IsIrreducible, IsProbablePrime, IsReal, IsZero, Isolate, Jacobi, Lll, MAX_DEGREE, MinimalPolynomial, MinimalPolynomialRaw, ModInverse, ModPow, Mul, MulRaw, MultiplicativeOrder, Neg, Norm, Nt, NthRoot, Num, NumberField, NumberFieldContaining, NumberFieldElement, NumberFieldGaussian, NumberFieldQuadratic, NumberFieldSplitting, PartialFractions, PermGroup, PermGroupAlternating, PermGroupFrom, PermGroupSymmetric, Poly, Polys, Pow, PowRaw, PrimeField, PrimitiveRoot, Qpoly, RationalOf, Re, RealRoots, Recognize, Resultant, Root, RootOfUnity, Roots, RootsIn, RootsOfUnity, RootsRaw, Sign, SimplestBetween, Simplify, SinPi, SinPiRaw, SplittingField, Sqrt, SqrtMod, SqrtRaw, SquareFree, Sub, SubRaw, TanPi, TanPiRaw, Totient, TotientRaw]
groups: [Algebra, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/algebraic";
import manifest from "../../src/manifest/algebraic.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "algebraic", library, manifest, curated: curated.algebraic });
