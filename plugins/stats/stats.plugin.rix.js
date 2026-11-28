/**
id: ratmath-stats
description: Exact probability, distributions, tests, regression and seeded simulation, from @ratmath/stats.
kind: host
mount: shelfStats
exports: [Anova, Bayes, Bernoulli, Beta, BetaPrior, Binomial, BinomialTest, Bootstrap, BootstrapClass, Cauchy, ChiSquare, ChiSquareTest, Coin, Compare, CompareModels, Continuous, Correlation, CorrelationTest, Count, Covariance, Coverage, Dataset, Deck, Dice, Die, DirichletPrior, Discrete, DiscreteUniform, Draw, Dummies, EstimatorStudy, Exponential, FDist, FTest, Fast, Finite, FiniteClass, FisherTest, Fit, FiveNumber, Frequencies, FromDensity, Gamma, GammaPrior, Geometric, Help, Histogram, HowOften, Hypergeometric, Iqr, KendallTest, KolmogorovCdf, KolmogorovTail, KruskalWallisTest, KsTest, Kurtosis, LeastSquares, LinearModel, LinearModelClass, Lognormal, Mad, MannWhitneyTest, MarkovChain, MarkovChainClass, Max, Mean, MeanInterval, Median, Min, Model, ModelClass, Modes, Moment, NegativeBinomial, Normal, NormalPrior, OrderStatistic, PermutationTest, Plan, Poisson, PolyFit, Power, PowerCurve, ProportionInterval, ProportionTest, Quantile, Quartiles, Random, Range, Ranks, RejectionRate, Rng, SampleSize, Sd, Show, SignTest, SimulatedEstimates, SimulatedRate, Skewness, SmirnovTail, SpearmanTest, Sqrt, StatsError, StudentT, Sum, Summary, TTest, TestResult, ToNumber, ToQ, ToValue, Transform, TrimmedMean, Uniform, Variance, VarianceInterval, VarianceTest, Weibull, WeightedMean, WilcoxonTest, ZTest]
groups: [Statistics, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/stats";
import manifest from "../../src/manifest/stats.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "stats", library, manifest, curated: curated.stats });
