/**
id: ratmath-numtheory
description: Primes with certificates, factoring, elliptic curves, class groups, zeta and L values, from @ratmath/numtheory.
kind: host
mount: shelfNumtheory
aliases: [numtheory]
exports: [AliquotSequence, AliquotSum, AmicablePairs, Bernoulli, BernoulliPolynomial, BigOmega, Carmichael, ClassGroup, ClassGroupClass, ClassNumber, ClassPolynomial, Classify, CoinWays, Compose, ContinuedFraction, Convergents, Crt, Dirichlet, DirichletCharacter, DirichletCharacterClass, DirichletGroup, DiscreteLog, DiscreteLogMod, Divisors, Ecm, EcmCurve, Egcd, EgyptianGreedy, EgyptianShortest, EllipticCurve, EllipticCurveClass, Equivalent, EulerCriterion, Expansion, Factor, FactorInteger, FactorialValuation, FieldClassNumber, FieldDiscriminant, Form, FormClass, FormToIdeal, FormatFactors, FourSquares, Frobenius, FromContinuedFraction, FromQuadratic, FundamentalUnit, GaussLemma, Gcd, GeneralizedBernoulli, HasPrimitiveRoot, Help, Hensel, HenselRoot, HurwitzZeta, Id, Ideal, IdealClassGroup, IntegralBasis, InverseForm, Iroot, IsMultiplicative, IsPerfect, IsPrime, IsProbablePrime, IsSquarefree, Isqrt, Jacobi, JacobiSteps, Jordan, Kronecker, KroneckerCharacter, LValue, LValueExact, Lcm, Legendre, LegendrePhi, LinearDiophantine, Liouville, Lll, LucasLehmer, Meissel, MillerRabinWitness, MinkowskiBound, Mobius, MobiusInversion, ModInverse, ModPow, MultiplicativeOrder, NextPrime, NonNegativeSolutions, NormEquation, NthPrime, NumberField, NumberFieldContaining, NumberFieldElement, NumberFieldGaussian, NumberFieldQuadratic, NumberFieldSplitting, NumberTheoryError, Omega, One, Order, OrderClass, PROVEN_BELOW, Padic, PadicClass, PadicNorm, PadicValuation, Pell, PellSolutions, PerfectNumbers, PeriodicContinuedFraction, Plan, PollardPm1, PollardRho, PolyMod, PrevPrime, PrimeAsTwoSquares, PrimeDecomposition, PrimeIdeal, PrimePi, Primes, PrimesBetween, PrimitiveRoot, PrimitiveRootMod, PrincipalForm, ProvePrime, PythagoreanTriples, QuadraticResidues, R2, R4, Radical, Recognize, ReducedForms, Regulator, Represent, Representations, RingOfIntegers, Rk, RootsMod, Sigma, SolveLinear, SolveLinearSystem, SqrtMod, SqrtsMod, Tau, Teichmuller, ThreeSquares, Totient, TrialDivide, TriplesWithHypotenuse, TriplesWithLeg, TwoSquares, TwoSquaresAll, TwoSquaresReason, Unit, UnitGroup, UnitGroupClass, Valuation, VerifyCertificate, VerifyComposite, ZetaExact, ZetaValue]
groups: [NumberTheory, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/numtheory";
import manifest from "../../src/manifest/numtheory.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "numtheory", library, manifest, curated: curated.numtheory });
