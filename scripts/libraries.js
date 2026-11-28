/**
 * The Shelf libraries the bridge exposes, and the RiX names they mount under.
 *
 * RiX's plugin catalog refuses two plugins that claim the same name, and RiX
 * ships its own .linalg, .complex, .stats, .logic and .symbolic. So every
 * library mounts under a name that starts with `shelf`, which RiX itself never
 * uses, and also under a short alias where one is free.
 *
 * `module` is what the plugin imports (default `ratmath/<name>`), and `types`
 * the package and file its declarations are read from (default
 * `@ratmath/<name>` and `index.d.ts`).
 */
export const LIBRARIES = [
    { name: "algebraic", mount: "shelfAlgebraic", aliases: ["algebraic"], groups: ["Algebra", "Exact"], summary: "Exact algebraic numbers, polynomial roots and factoring, number fields, exact trigonometry" },
    { name: "analytic", mount: "shelfAnalytic", aliases: ["analytic"], groups: ["Analysis", "Certified"], summary: "Certified values, ranges, integrals, zeros, series, limits and differential equations" },
    { name: "linalg", mount: "shelfLinalg", aliases: ["matrix"], groups: ["LinearAlgebra", "Exact"], summary: "Exact linear algebra; eigenvalues as exact algebraic numbers" },
    { name: "graphics", mount: "shelfGraphics", aliases: ["graphics"], groups: ["Graphics", "Certified"], summary: "Certified plots, regions and curves as SVG, TikZ, PGFPlots or text" },
    { name: "structures", mount: "shelfStructures", aliases: ["structures"], groups: ["Algebra", "Exact"], summary: "Several-variable polynomials, Gröbner bases, groups, rings, fields and Galois theory" },
    { name: "symbolic", mount: "shelfSymbolic", aliases: [], groups: ["Symbolic", "Exact"], summary: "Verified simplification, solving, calculus and step-by-step explanations" },
    { name: "complex", mount: "shelfComplex", aliases: [], groups: ["Complex", "Exact"], summary: "Exact complex numbers, quaternions, octonions, Möbius maps and certified complex analysis" },
    { name: "cayley", module: "@ratmath/complex/cayley", types: ["@ratmath/complex", "cayley.d.ts"], mount: "shelfCayley", aliases: [], groups: ["Complex", "Exact"], summary: "Exact quaternions, octonions, Cayley–Dickson algebras, rotations and Hurwitz integers" },
    { name: "discrete", mount: "shelfDiscrete", aliases: ["discrete"], groups: ["Discrete", "Exact"], summary: "Counting, graphs, games, codes, linear programs and exact series" },
    { name: "stats", mount: "shelfStats", aliases: [], groups: ["Statistics", "Exact"], summary: "Exact probability, distributions, tests, regression and seeded simulation" },
    { name: "numtheory", mount: "shelfNumtheory", aliases: ["numtheory"], groups: ["NumberTheory", "Exact"], summary: "Primes with certificates, factoring, elliptic curves, class groups, zeta and L values" },
    { name: "logic", mount: "shelfLogic", aliases: [], groups: ["Logic", "Exact"], summary: "Propositional and predicate logic, proofs, circuits, automata and grammars" },
    { name: "chaos", mount: "shelfChaos", aliases: ["chaos"], groups: ["Dynamics", "Certified"], summary: "Exact orbits, proven periodic points, fractals, cellular automata and L-systems" },
    { name: "geo", mount: "shelfGeo", aliases: ["geo"], groups: ["Geometry", "Exact"], summary: "Exact plane, spherical, hyperbolic, projective and finite geometry, with theorem proving" },
    { name: "finance", mount: "shelfFinance", aliases: ["finance"], groups: ["Finance", "Exact"], summary: "Exact interest, annuities, bonds, loans, portfolios and scenario building blocks" },
];
