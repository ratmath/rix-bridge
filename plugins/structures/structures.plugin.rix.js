/**
id: ratmath-structures
description: Several-variable polynomials, Gröbner bases, groups, rings, fields and Galois theory, from @ratmath/structures.
kind: host
mount: shelfStructures
aliases: [structures]
exports: [AbelianGroup, AbelianGroupClass, AbelianGroups, AbelianInvariants, Action, ActionClass, Alternating, AutomorphismGroup, Automorphisms, Burnside, ChainComplex, ChainComplexClass, CharacterTable, CharacterTableClass, ChineseRemainder, ClassFunction, ClassicalProblems, CompanionMatrix, CompleteHomogeneous, ConjugationAction, Constructible, ConstructiblePolygon, Content, ConwayField, ConwayPolynomial, Coset, CosetAction, Crt, CycleString, CycleType, Cyclic, CyclicProduct, Cyclotomic, CyclotomicFromPowers, CyclotomicInt, CyclotomicOf, CyclotomicRoot, Det, Dicyclic, Dihedral, DirectProduct, Discriminant, EisensteinIntegers, Elementary, EliminationOrder, Extension, ExtensionClass, Factor, FirstIsomorphism, FormatModular, FormatUnivariate, FormatWord, Fractions, FromCycles, FromPermGroup, FromRelations, GL, GaloisField, GaussianIntegers, Gcd, Groebner, GroebnerBasis, Group, GroupFromElements, GroupFromTable, GroupGenerate, Heisenberg, Help, Hessian, Homomorphism, HomomorphismClass, Ideal, IdealClass, Identify, IdentityMap, Inclusion, InnerAutomorphism, IntegerModule, IntegerPrimitive, Inversions, InvertWord, IsEven, IsIrreducible, IsIsomorphic, IsOdd, IsSymmetric, Isomorphism, Jacobian, KleinFour, LargeGroups, Lcm, MPoly, MatrixGroup, MatrixModule, Metacyclic, NumberField, NumberFieldContaining, NumberFieldGaussian, NumberFieldQuadratic, NumberFieldSplitting, NumberOfGroups, ORDERS, PSL, ParseWord, PermChain, PermGroup, PermGroupAlternating, PermGroupFrom, PermGroupSymmetric, PermutationGroup, PolyRing, PolynomialDomain, PowerSum, Presentation, PresentationClass, PresentationOf, PrimeField, PrimitivePart, Projection, QQ, QuadraticIdeal, QuadraticInteger, QuadraticRing, QuadraticRingClass, Quaternion, QuotientElement, QuotientRing, RadicalExpression, RationalFunction, ReduceWord, RegularAction, RegularPolygon, Resultant, Ring, RootOfUnityByRadicals, SL, SMALL_ORDER_LIMIT, SPolynomial, SchreierSims, SecondIsomorphism, SemidirectProduct, Sign, SmallGroups, SmithForm, Solve, SolveByRadicals, SquareFree, SquareFreePart, Sylvester, Symmetric, ThirdIsomorphism, ToElementary, TowerElement, TrivialMap, TryHomomorphism, ZZ, Zn, ZnRing]
groups: [Algebra, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/structures";
import manifest from "../../src/manifest/structures.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "structures", library, manifest, curated: curated.structures });
