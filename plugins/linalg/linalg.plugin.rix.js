/**
id: ratmath-linalg
description: Exact linear algebra; eigenvalues as exact algebraic numbers, from @ratmath/linalg.
kind: host
mount: shelfLinalg
aliases: [matrix]
exports: [Algebraic, AlgebraicMatrix, AlgebraicReal, AlgebraicRealRational, AlgebraicVector, CertifyRoot, Charpoly, CharpolyRaw, Cholesky, ComplexAlgebraic, ComplexField, Cond, Coshm, Cosm, Definiteness, Det, DetRaw, Eigenspace, Eigenvalues, EigenvaluesRaw, Eigenvectors, EigenvectorsRaw, Exact, Expm, Field, Float, GramSchmidt, Help, Hermite, IntegerImage, IntegerKernel, Interval, Inverse, InverseRaw, Jordan, JordanAlgebraic, Ldl, LeastSquares, LeastSquaresRaw, Live, LllReduce, Logm, Lu, Matrix, MatrixFrom, MatrixFromPairs, MatrixIdentity, MatrixZeros, Methods, Multiply, MultiplyRaw, Norm, Nullspace, NullspaceRaw, NumberFieldOps, Poly, Power, PowerRaw, Powm, Pseudoinverse, PseudoinverseRaw, Qr, Rank, RankRaw, Refinement, Rref, RrefRaw, Similarity, SingularValues, Sinhm, Sinm, Smith, Solve, SolveIntervals, SolveRaw, Spaces, Sqrtm, Svd, SymmetricEigen, Teach, Trace, TraceRaw]
groups: [LinearAlgebra, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

// Written by scripts/generate.js. Hand-tuned calls live in src/curated/.

import * as library from "ratmath/linalg";
import manifest from "../../src/manifest/linalg.json" with { type: "json" };
import { libraryInstaller } from "../../src/library.js";
import { curated } from "../../src/curated/index.js";

export const install = libraryInstaller({ name: "linalg", library, manifest, curated: curated.linalg });
