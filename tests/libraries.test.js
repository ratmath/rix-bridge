import { describe, expect, test } from "bun:test";
import { session } from "./session.js";

describe("ratmath-linalg bridge (.matrix)", () => {
    const rix = session();
    rix("A := [[2, 1], [1, 3]]");

    test("exact determinants, inverses and solutions", () => {
        expect(rix(".matrix.Det(A)")).toBe("5");
        expect(rix(".matrix.Inverse(A)")).toBe("[[3/5, -1/5], [-1/5, 2/5]]");
        expect(rix(".matrix.Solve(A, [1, 2])")).toBe("[1/5, 3/5]");
        expect(rix(".matrix.Inverse([[1, 2], [2, 4]])")).toBe("_");
    });

    test("underdetermined and inconsistent systems", () => {
        expect(rix(".matrix.Solve([[1, 1], [2, 2]], [1, 2])")).toBe("{= particular=[1, 0], basis=[[-1, 1]] }");
        expect(rix(".matrix.Solve([[1, 1], [2, 2]], [1, 3])")).toBe("_");
        expect(rix(".matrix.Rref([[1, 2, 3], [2, 4, 7]])")).toBe("{= matrix=[[1, 2, 0], [0, 0, 1]], pivots=[1, 3] }");
        expect(rix(".matrix.Nullspace([[1, 2], [2, 4]])")).toBe("[[-2, 1]]");
    });

    test("eigenvalues are exact algebraic numbers", () => {
        expect(rix(".matrix.Charpoly(A)")).toBe("[5, -5, 1]");
        const text = rix("e := .matrix.Eigenvalues(A); [e[1][:value][:text], e[2][:value][:text]]");
        expect(text).toBe("[(5 − √5)/2, (5 + √5)/2]");
        expect(rix(".algebraic.Mul(e[1][:value], e[2][:value])")).toBe("5");
        expect(rix(".matrix.Eigenvalues([[2, 0], [0, 3]])")).toBe("[{= value=2, multiplicity=1 }, {= value=3, multiplicity=1 }]");
        expect(rix(".matrix.Eigenvalues([[0, -1], [1, 0]])[1][:value][:text]")).toBe("i");
    });
});

describe("ratmath-algebraic bridge (.algebraic)", () => {
    const rix = session();

    test("arithmetic stays exact, also after assignment", () => {
        rix("r := .algebraic.Sqrt(2)");
        expect(rix("r[:text]")).toBe("√2");
        expect(rix(".algebraic.Mul(r, r)")).toBe("2");
        expect(rix(".algebraic.Format(.algebraic.Pow(.algebraic.Add(r, 1), 2))")).toBe("3 + 2√2");
        expect(rix(".algebraic.MinimalPolynomial(.algebraic.Add(r, .algebraic.Sqrt(3)))")).toBe("[1, 0, -10, 0, 1]");
        expect(rix(".algebraic.Compare(r, 3/2)")).toBe("-1");
    });

    test("roots, factoring and exact trigonometry", () => {
        expect(rix(".algebraic.Roots([-2, 0, 1])[2][:value][:text]")).toBe("√2");
        expect(rix(".algebraic.Factor([-1, 0, 0, 0, 1])")).toBe("{= content=1, factors=[{= factor=[-1, 1], multiplicity=1 }, {= factor=[1, 1], multiplicity=1 }, {= factor=[1, 0, 1], multiplicity=1 }] }");
        expect(rix(".algebraic.CosPi(1/5)[:text]")).toBe("(1 + √5)/4");
        expect(rix(".algebraic.CosPi(1/3)")).toBe("1/2");
    });

    test("continued fractions and number theory", () => {
        expect(rix(".algebraic.ContinuedFraction(.algebraic.Sqrt(2), 5)")).toBe("[1, 2, 2, 2, 2]");
        expect(rix(".algebraic.Convergents([3, 7, 16])")).toBe("[3, 3..1/7, 3..16/113]");
        expect(rix(".algebraic.FromContinuedFraction([1], [2])[:text]")).toBe("√2");
        expect(rix(".algebraic.FactorInteger(360)")).toBe("[{= prime=2, exponent=3 }, {= prime=3, exponent=2 }, {= prime=5, exponent=1 }]");
    });
});

describe("ratmath-graphics bridge (.graphics)", () => {
    const rix = session();

    test("plots as SVG by default and as text on request", () => {
        expect(rix('.graphics.Plot("x", -1:1)').startsWith("<svg")).toBe(true);
        const text = rix('.graphics.Plot("x^2 - 1", -2:2, -2:3, {= format="ascii", cols=40 })');
        expect(text.split("\n").length).toBeGreaterThan(8);
        expect(text).toContain("+");
    });

    test("analytic handles, regions and implicit curves", () => {
        expect(rix('.graphics.Plot(.analytic.Fn("sin(x)"), -4:4, -2:2, {= format="ascii", quick=1 })')).toContain("|");
        expect(rix('.graphics.Region("x + 2y < 3 && 0 <= x && 0 <= y", -1:4, -1:3, {= format="tikz" })')).toContain("tikzpicture");
        expect(rix('.graphics.Curve("x^2 + y^2 = 4", -3:3, -3:3, {= format="ascii", quick=1 })')).toContain("/");
    });
});
