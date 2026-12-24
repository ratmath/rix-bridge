import { whole } from "../host.js";
import * as L from "ratmath/linalg";
import { fromRix, toRix } from "../convert.js";
import { algebraicToRix } from "../algebraic-value.js";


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
    ["Det", ([a]) => toRix(exactOf(L.det(matrixArg(a, ".shelf.linalg.Det"))))],
    ["Rank", ([a]) => toRix(exactOf(L.rank(matrixArg(a, ".shelf.linalg.Rank"))))],
    ["Trace", ([a]) => toRix(exactOf(L.trace(matrixArg(a, ".shelf.linalg.Trace"))))],
    ["Rref", ([a]) => {
        const { matrix, pivots } = exactOf(L.rref(matrixArg(a, ".shelf.linalg.Rref")));
        return record({ matrix: matrixToRix(matrix), pivots: toRix(pivots.map((p) => p + 1)) });
    }],
    ["Solve", ([a, b]) => {
        const out = exactOf(L.solve(matrixArg(a, ".shelf.linalg.Solve"), vectorArg(b, ".shelf.linalg.Solve")));
        if (out.status === "none") return null;
        const x = matrixToRix(out.x, { column: true });
        if (out.status === "unique") return x;
        return record({ particular: x, basis: { type: "sequence", values: out.basis.map((v) => matrixToRix(v, { column: true })) } });
    }],
    ["Inverse", ([a]) => matrixToRix(exactOf(L.inverse(matrixArg(a, ".shelf.linalg.Inverse"))))],
    ["Nullspace", ([a]) => ({ type: "sequence", values: exactOf(L.nullspace(matrixArg(a, ".shelf.linalg.Nullspace"))).map((v) => matrixToRix(v, { column: true })) })],
    ["Multiply", ([a, b]) => matrixToRix(exactOf(L.multiply(matrixArg(a, ".shelf.linalg.Multiply"), matrixArg(b, ".shelf.linalg.Multiply"))))],
    ["Power", ([a, k]) => matrixToRix(exactOf(L.power(matrixArg(a, ".shelf.linalg.Power"), whole(k, ".shelf.linalg.Power"))))],
    ["Charpoly", ([a]) => toRix(exactOf(L.charpoly(matrixArg(a, ".shelf.linalg.Charpoly"))))],
    ["Eigenvalues", ([a]) => {
        const { real = [], complex = [] } = exactOf(L.eigenvalues(matrixArg(a, ".shelf.linalg.Eigenvalues")));
        return {
            type: "sequence",
            values: [...real, ...complex].map((e) => record({ value: algebraicToRix(e.value), multiplicity: toRix(e.multiplicity) })),
        };
    }],
    ["Eigenvectors", ([a]) => {
        const found = exactOf(L.eigenvectors(matrixArg(a, ".shelf.linalg.Eigenvectors")));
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
        const out = exactOf(L.leastSquares(matrixArg(a, ".shelf.linalg.LeastSquares"), vectorArg(b, ".shelf.linalg.LeastSquares")));
        return matrixToRix(out?.x ?? out, { column: true });
    }],
    ["Pseudoinverse", ([a]) => matrixToRix(exactOf(L.pseudoinverse(matrixArg(a, ".shelf.linalg.Pseudoinverse"))))],
]);

