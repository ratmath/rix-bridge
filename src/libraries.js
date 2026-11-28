/**
 * The Shelf libraries the bridge exposes. Each is a collection inside the one
 * RiX mount: `.shelf.linalg`, `.shelf.stats`, ... RiX ships its own .linalg,
 * .stats, .complex, .logic and .symbolic, so the libraries do not take those
 * top-level names; under `.shelf` every library keeps its own name.
 *
 * `module` is what the library is imported from (default `ratmath/<name>`),
 * and `types` the package and file its declarations are read from (default
 * `@ratmath/<name>` and `index.d.ts`).
 */
export const LIBRARIES = [
    { name: "algebraic", groups: ["Algebra", "Exact"], summary: "Exact algebraic numbers, polynomial roots and factoring, number fields, exact trigonometry" },
    { name: "analytic", groups: ["Analysis", "Certified"], summary: "Certified values, ranges, integrals, zeros, series, limits and differential equations" },
    { name: "linalg", groups: ["LinearAlgebra", "Exact"], summary: "Exact linear algebra; eigenvalues as exact algebraic numbers" },
    { name: "graphics", groups: ["Graphics", "Certified"], summary: "Certified plots, regions and curves as SVG, TikZ, PGFPlots or text" },
    { name: "structures", groups: ["Algebra", "Exact"], summary: "Several-variable polynomials, Gröbner bases, groups, rings, fields and Galois theory" },
    { name: "symbolic", groups: ["Symbolic", "Exact"], summary: "Verified simplification, solving, calculus and step-by-step explanations" },
    { name: "complex", groups: ["Complex", "Exact"], summary: "Exact complex numbers, quaternions, octonions, Möbius maps and certified complex analysis" },
    { name: "cayley", module: "@ratmath/complex/cayley", types: ["@ratmath/complex", "cayley.d.ts"], groups: ["Complex", "Exact"], summary: "Exact quaternions, octonions, Cayley–Dickson algebras, rotations and Hurwitz integers" },
    { name: "discrete", groups: ["Discrete", "Exact"], summary: "Counting, graphs, games, codes, linear programs and exact series" },
    { name: "stats", groups: ["Statistics", "Exact"], summary: "Exact probability, distributions, tests, regression and seeded simulation" },
    { name: "numtheory", groups: ["NumberTheory", "Exact"], summary: "Primes with certificates, factoring, elliptic curves, class groups, zeta and L values" },
    { name: "logic", groups: ["Logic", "Exact"], summary: "Propositional and predicate logic, proofs, circuits, automata and grammars" },
    { name: "chaos", groups: ["Dynamics", "Certified"], summary: "Exact orbits, proven periodic points, fractals, cellular automata and L-systems" },
    { name: "geo", groups: ["Geometry", "Exact"], summary: "Exact plane, spherical, hyperbolic, projective and finite geometry, with theorem proving" },
    { name: "finance", groups: ["Finance", "Exact"], summary: "Exact interest, annuities, bonds, loans, portfolios and scenario building blocks" },
];
