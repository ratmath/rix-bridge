/**
id: ratmath-analytic
description: Certified values, ranges, integrals, zeros, series, limits and differential equations, from @ratmath/analytic.
kind: host
mount: shelfAnalytic
aliases: [analytic]
exports: [Acos, Alias, AnalyticError, AnalyticFunction, Antiderivative, Asin, Atan, BVPSolution, Bernoulli, Bisection, BitsForDigits, Breaks, Bvp, CONSTANTS, Call, Cbrt, ChangeOfVariables, ChebyshevNodes, ClassifyPDE, CompileFloat, ConstantsValue, Convolution, Cos, Cosh, CreateScope, Curl, Curve, CurveClass, Cyclotomic, CyclotomicClass, CyclotomicOf, CyclotomicRoot, DEFAULTS, Darboux, DeltaFor, Derivative, Dft, Differences, Differentiate, Divergence, DivergenceTheorem, Domain, DomainClass, Enclose, EncloseAst, EquallySpaced, Erf, ErfFloat, ExactEquation, ExactOf, Exp, Extrema, ExtremaRaw, FUNCTIONS, Fft, Field, FirstOrder, FixedPoint, FloatOp, FloatParts, Fn, FnRaw, Format, Formula, Fourier, FourierSeries, FourierTransform, FourierTransformClass, FreeVariables, FunctionSequence, FunctionSequenceClass, GaussLegendre, GaussRule, GradientDescent, Greens, Heat, HeatLine, Help, Inflections, Integral, Interpolate, InverseFourier, InverseFourierClass, InverseLaplace, Jacobian, Jet, Lagrange, Laplace, LaplaceDisc, LaplaceRectangle, LaplaceSolve, LeastSquares, Legendre, LineIntegral, LinearODE, LinearSystem, Live, Log, Log1p, Metric, MetricClass, ModelOf, NearestDouble, Newton, Num, ODESolution, Ode, OdeMethod, Op, Parse, ParsePiecewiseText, PartialFractions, Pde, Piecewise, PiecewiseFunction, PlanarSystem, PlanarSystemClass, Poles, Potential, Power, PowerSeries, PowerSeriesClass, Quadrature, QuadratureRule, Range, Reciprocal, Recursive, RecursiveSequence, Refinement, Region, RegionFrom, Richardson, Romberg, RootOfUnity, Roundoff, Sample, ScalarField, Secant, Sequence, SequenceClass, Series, SeriesClass, SeriesSolution, SimplestBetween, Simplify, Sin, Sinh, SinusoidSamples, Spline, Sqrt, Stability, StepSizeStudy, Stokes, SturmLiouville, Sum, Surface, SurfaceClass, SurfaceIntegral, TM, TMConstant, TMPolynomial, TMX, Tan, Tanh, TaylorModel, TaylorModelConstant, TaylorModelPolynomial, TaylorModelX, TaylorRemainder, Tidy, ToRational, Transport, V, Value, VerifyCertificate, VerifySequenceCertificate, Wave, Where, Zeros, ZerosRaw]
groups: [Analysis, Certified]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/analytic";
import manifest from "../../src/manifest/analytic.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "analytic", library, manifest, curated: curated.analytic });
