/**
id: ratmath-linalg
description: Exact linear algebra from @ratmath/linalg; eigenvalues come back as exact algebraic numbers.
kind: host
mount: matrix
exports: [Det, Rank, Trace, Rref, Solve, Inverse, Nullspace, Multiply, Power, Charpoly, Eigenvalues, Eigenvectors, LeastSquares, Pseudoinverse]
groups: [LinearAlgebra, Exact]
permissions: []
deterministic: true
defaultEnabled: false
**/

import * as L from "@ratmath/linalg";
import { fromRix, toRix } from "../../src/convert.js";
import { algebraicToRix } from "../../src/algebraic-value.js";

import { collectionInstaller } from "../../src/host.js";

/** A RiX matrix (a sequence of rows) or vector (a sequence of numbers). */
function matrixArg(value, who) {
    const rows = fromRix(value);
    if (!Array.isArray(rows) || rows.length === 0) throw new Error(`${who} expects a matrix such as [[1, 2], [3, 4]]`);
    return rows;
}

const vectorArg = (value, who) => {
    const v = matrixArg(value, who);
    return Array.isArray(v[0]) ? v : v.map((x) => [x]);
};

/** A linalg Matrix as RiX rows; a single column comes back as a plain sequence. */
function matrixToRix(m, { column = false } = {}) {
    if (m === null || m === undefined) return null;
    const rows = m.toArray();
    if (column && m.cols === 1) return toRix(rows.map((r) => r[0]));
    return toRix(rows);
}

const record = (fields) => ({ type: "map", entries: new Map(Object.entries(fields)) });
const exactOf = (job) => (typeof job?.exact === "function" ? job.exact() : job);

export const HELPERS = new Map([
    ["Det", ([a]) => toRix(exactOf(L.det(matrixArg(a, ".matrix.Det"))))],
    ["Rank", ([a]) => toRix(exactOf(L.rank(matrixArg(a, ".matrix.Rank"))))],
    ["Trace", ([a]) => toRix(exactOf(L.trace(matrixArg(a, ".matrix.Trace"))))],
    ["Rref", ([a]) => {
        const { matrix, pivots } = exactOf(L.rref(matrixArg(a, ".matrix.Rref")));
        return record({ matrix: matrixToRix(matrix), pivots: toRix(pivots.map((p) => p + 1)) });
    }],
    ["Solve", ([a, b]) => {
        const out = exactOf(L.solve(matrixArg(a, ".matrix.Solve"), vectorArg(b, ".matrix.Solve")));
        if (out.status === "none") return null;
        const x = matrixToRix(out.x, { column: true });
        if (out.status === "unique") return x;
        return record({ particular: x, basis: { type: "sequence", values: out.basis.map((v) => matrixToRix(v, { column: true })) } });
    }],
    ["Inverse", ([a]) => matrixToRix(exactOf(L.inverse(matrixArg(a, ".matrix.Inverse"))))],
    ["Nullspace", ([a]) => ({ type: "sequence", values: exactOf(L.nullspace(matrixArg(a, ".matrix.Nullspace"))).map((v) => matrixToRix(v, { column: true })) })],
    ["Multiply", ([a, b]) => matrixToRix(exactOf(L.multiply(matrixArg(a, ".matrix.Multiply"), matrixArg(b, ".matrix.Multiply"))))],
    ["Power", ([a, k]) => matrixToRix(exactOf(L.power(matrixArg(a, ".matrix.Power"), Number(fromRix(k).numerator))))],
    ["Charpoly", ([a]) => toRix(exactOf(L.charpoly(matrixArg(a, ".matrix.Charpoly"))))],
    ["Eigenvalues", ([a]) => {
        const { real = [], complex = [] } = exactOf(L.eigenvalues(matrixArg(a, ".matrix.Eigenvalues")));
        return {
            type: "sequence",
            values: [...real, ...complex].map((e) => record({ value: algebraicToRix(e.value), multiplicity: toRix(e.multiplicity) })),
        };
    }],
    ["Eigenvectors", ([a]) => {
        const found = exactOf(L.eigenvectors(matrixArg(a, ".matrix.Eigenvectors")));
        return {
            type: "sequence",
            values: found.filter((e) => e.vectors?.length).map((e) => record({
                value: e.value?.poly ? algebraicToRix(e.value) : toRix(e.value),
                multiplicity: toRix(e.multiplicity),
                vectors: { type: "sequence", values: e.vectors.map((v) => matrixToRix(v, { column: true })) },
            })),
        };
    }],
    ["LeastSquares", ([a, b]) => {
        const out = exactOf(L.leastSquares(matrixArg(a, ".matrix.LeastSquares"), vectorArg(b, ".matrix.LeastSquares")));
        return matrixToRix(out?.x ?? out, { column: true });
    }],
    ["Pseudoinverse", ([a]) => matrixToRix(exactOf(L.pseudoinverse(matrixArg(a, ".matrix.Pseudoinverse"))))],
]);

export const install = collectionInstaller(HELPERS);
