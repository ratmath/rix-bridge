import { describe, expect, test } from "bun:test";
import { session } from "./session.js";

describe("ratmath-linalg bridge (.shelf.linalg)", () => {
    const rix = session();
    rix("A := [[2, 1], [1, 3]]");

    test("exact determinants, inverses and solutions", () => {
        expect(rix(".shelf.linalg.Det(A)")).toBe("5");
        expect(rix(".shelf.linalg.Inverse(A)")).toBe("[[3/5, -1/5], [-1/5, 2/5]]");
        expect(rix(".shelf.linalg.Solve(A, [1, 2])")).toBe("[1/5, 3/5]");
        expect(rix(".shelf.linalg.Inverse([[1, 2], [2, 4]])")).toBe("_");
    });

    test("underdetermined and inconsistent systems", () => {
        expect(rix(".shelf.linalg.Solve([[1, 1], [2, 2]], [1, 2])")).toBe("{= particular=[1, 0], basis=[[-1, 1]] }");
        expect(rix(".shelf.linalg.Solve([[1, 1], [2, 2]], [1, 3])")).toBe("_");
        expect(rix(".shelf.linalg.Rref([[1, 2, 3], [2, 4, 7]])")).toBe("{= matrix=[[1, 2, 0], [0, 0, 1]], pivots=[1, 3] }");
        expect(rix(".shelf.linalg.Nullspace([[1, 2], [2, 4]])")).toBe("[[-2, 1]]");
    });

    test("eigenvalues are exact algebraic numbers", () => {
        expect(rix(".shelf.linalg.Charpoly(A)")).toBe("[5, -5, 1]");
        const text = rix("e := .shelf.linalg.Eigenvalues(A); [e[1][:value][:text], e[2][:value][:text]]");
        expect(text).toBe("[(5 − √5)/2, (5 + √5)/2]");
        expect(rix(".shelf.algebraic.Mul(e[1][:value], e[2][:value])")).toBe("5");
        expect(rix(".shelf.linalg.Eigenvalues([[2, 0], [0, 3]])")).toBe("[{= value=2, multiplicity=1 }, {= value=3, multiplicity=1 }]");
        expect(rix(".shelf.linalg.Eigenvalues([[0, -1], [1, 0]])[1][:value][:text]")).toBe("i");
    });
});

describe("ratmath-algebraic bridge (.shelf.algebraic)", () => {
    const rix = session();

    test("arithmetic stays exact, also after assignment", () => {
        rix("r := .shelf.algebraic.Sqrt(2)");
        expect(rix("r[:text]")).toBe("√2");
        expect(rix(".shelf.algebraic.Mul(r, r)")).toBe("2");
        expect(rix(".shelf.algebraic.Format(.shelf.algebraic.Pow(.shelf.algebraic.Add(r, 1), 2))")).toBe("3 + 2√2");
        expect(rix(".shelf.algebraic.MinimalPolynomial(.shelf.algebraic.Add(r, .shelf.algebraic.Sqrt(3)))")).toBe("[1, 0, -10, 0, 1]");
        expect(rix(".shelf.algebraic.Compare(r, 3/2)")).toBe("-1");
    });

    test("roots, factoring and exact trigonometry", () => {
        expect(rix(".shelf.algebraic.Roots([-2, 0, 1])[2][:value][:text]")).toBe("√2");
        expect(rix(".shelf.algebraic.Factor([-1, 0, 0, 0, 1])")).toBe("{= content=1, factors=[{= factor=[-1, 1], multiplicity=1 }, {= factor=[1, 1], multiplicity=1 }, {= factor=[1, 0, 1], multiplicity=1 }] }");
        expect(rix(".shelf.algebraic.CosPi(1/5)[:text]")).toBe("(1 + √5)/4");
        expect(rix(".shelf.algebraic.CosPi(1/3)")).toBe("1/2");
    });

    test("continued fractions and number theory", () => {
        expect(rix(".shelf.algebraic.ContinuedFraction(.shelf.algebraic.Sqrt(2), 5)")).toBe("[1, 2, 2, 2, 2]");
        expect(rix(".shelf.algebraic.Convergents([3, 7, 16])")).toBe("[3, 3..1/7, 3..16/113]");
        expect(rix(".shelf.algebraic.FromContinuedFraction([1], [2])[:text]")).toBe("√2");
        expect(rix(".shelf.algebraic.FactorInteger(360)")).toBe("[{= prime=2, exponent=3 }, {= prime=3, exponent=2 }, {= prime=5, exponent=1 }]");
    });
});

describe("ratmath-graphics bridge (.shelf.graphics)", () => {
    const rix = session();

    test("plots as SVG by default and as text on request", () => {
        expect(rix('.shelf.graphics.Plot("x", -1:1)').startsWith("<svg")).toBe(true);
        const text = rix('.shelf.graphics.Plot("x^2 - 1", -2:2, -2:3, {= format="ascii", cols=40 })');
        expect(text.split("\n").length).toBeGreaterThan(8);
        expect(text).toContain("+");
    });

    test("analytic handles, regions and implicit curves", () => {
        expect(rix('.shelf.graphics.Plot(.shelf.analytic.Fn("sin(x)"), -4:4, -2:2, {= format="ascii", quick=1 })')).toContain("|");
        expect(rix('.shelf.graphics.Region("x + 2y < 3 && 0 <= x && 0 <= y", -1:4, -1:3, {= format="tikz" })')).toContain("tikzpicture");
        expect(rix('.shelf.graphics.Curve("x^2 + y^2 = 4", -3:3, -3:3, {= format="ascii", quick=1 })')).toContain("/");
    });
});
