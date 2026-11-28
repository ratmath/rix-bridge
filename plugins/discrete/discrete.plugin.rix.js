/**
id: ratmath-discrete
description: Counting, graphs, games, codes, linear programs and exact series, from @ratmath/discrete.
kind: host
mount: shelfDiscrete
aliases: [discrete]
exports: [Adjacency, AdjustedWinner, AffinePlane, AllPairsShortestPaths, Apportion, Approval, AreOrthogonal, Assignment, Automorphisms, BackwardInduction, BallSize, Bell, Bfs, Biconnected, BimatrixGame, BimatrixGameClass, Binomial, BipartiteMatching, Bipartition, BlockDesign, BlockingPairs, Blocks, BooleanLattice, Borda, Bridges, CartesianProduct, Catalan, Center, Cgame, CharacteristicPolynomial, CheckFlow, CheckKuratowski, CheckLinearProgram, CheckMatching, ChromaticNumber, ChromaticPolynomial, Circulant, ClosedSum, Cnf, CodeBounds, Collision, Combinations, Complete, CompleteBipartite, CompleteDigraph, CompleteMultipartite, Components, CompositionCount, Compositions, Condensation, Condorcet, CooperativeGame, Core, CoreVertices, CountColourings, CountModels, CutVertices, CycleGraph, CycleIndex, CyclicLatinSquare, DerangementCount, Derangements, Determinant, Dfs, Diameter, Digraph, DirectedCycle, DiscreteError, DisjointUnion, Distance, Distances, DivideAndConquer, DivisorLattice, Dnf, DoubleFactorial, Down, DyckWords, Eccentricity, Egf, EmbeddingGenus, EmptyGraph, EulerTour, Eulerian, Factorial, FallingFactorial, Family, Fibonacci, FindCycle, FromDifferenceSet, FromMinterms, FromPartition, FromPrufer, Game, GameStar, GameZero, Genus, Girth, Graph, GraphClass, GreedyColouring, Grid, GuessRecurrence, HamiltonCycle, HamiltonPath, HammingCode, Help, Hypercube, IPResult, ImpartialGame, InCore, InclusionExclusion, InstantRunoff, IntegerProgram, IsAcyclic, IsBipartite, IsConnected, IsFeasible, IsForest, IsIsomorphic, IsLatinSquare, IsPerfect, IsPlanar, IsProperColouring, IsStronglyConnected, IsTree, Isomorphism, Join, Kneser, KnownSeries, LPResult, LabelledTrees, Laplacian, LexicographicProduct, LinearCode, LinearCodeClass, LinearProgram, LinearRecurrence, Logic, Lucas, MasterTheorem, MatrixGame, MatrixGameSolution, MaxFlow, MaximalCliques, MaximumClique, MaximumIndependentSet, MaximumMatching, Maxterms, Mex, Minimize, MinimumSpanningTree, Minterms, Multichoose, Multinomial, Multisets, Nim, OrthogonalLatinSquares, ParityCode, ParseProblem, PartitionCount, PartitionLattice, Partitions, PartizanGame, PascalRow, PathGraph, PatternInventory, Periphery, Permutations, Petersen, Pigeonhole, Plan, Planarity, Platonic, Plurality, Poset, PosetClass, PowerSeries, PrimeImplicants, Problem, Product, ProjectivePlane, Prufer, Radius, Random, RandomGraph, RandomGraphWithEdges, RandomTree, RationalSeries, RationalSeriesClass, Reachable, Recurrence, ReedSolomon, Relation, RelationClass, RepetitionCode, RisingFactorial, Rng, SaddlePoints, Series, SeriesPoly, SetPartitions, Shapley, ShortestPath, ShortestPaths, Sieve, SolveSquare, SpanningTreeCount, SpanningTreesFromSpectrum, Spectrum, StableMatching, Star, StarGame, SteinerTripleSystem, Stirling1, Stirling2, StrongProduct, StronglyConnectedComponents, Subsets, SubtractionGame, Surjections, Symmetry, TensorProduct, ToWeight, TopologicalOrder, TransitiveTournament, Transportation, TruthTable, Turan, Union, Up, Walks, WeightedVoting, Wheel, Words]
groups: [Discrete, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/discrete";
import manifest from "../../src/manifest/discrete.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "discrete", library, manifest, curated: curated.discrete });
