# @ratmath/rix-bridge

Lets RiX programs use the RatMath Shelf: the fourteen ratmath JavaScript
libraries, about 1,850 functions and classes. RiX itself depends only on
`@ratmath/core`. This package depends on the libraries and translates values
both ways. A program opts in with one flag, so RiX stays independent of them.

```rix
.shelfStats.Dice(2).Prob(p -> p[1] + p[2] == 7)              ## 1/6
.numtheory.FormatFactors(.numtheory.Factor(2^64 + 1))         ## 274177 · 67280421310721
.shelfSymbolic.Integrate("x*exp(x)")[:text]                   ## x*exp(x) - exp(x) + C   (proven: ...)
G := .structures.Symmetric(4);
G.ClassEquation()[:text]                                      ## 24 = 1 + 3 + 6 + 6 + 8
T := .geo.Triangle([0, 0], [4, 0], [1, 3]);
T.Circumcenter()[:text]                                       ## (2, 1)
.matrix.Solve([[2, 1], [1, 3]], [1, 2])                       ## [1/5, 3/5]
```

## Mounts

Every library mounts under a name that starts with `shelf`. RiX has its own
`.linalg`, `.complex`, `.stats`, `.logic`, `.symbolic` and `.cayley`, and its
plugin catalog refuses two plugins with one name, so those six Shelf
libraries have only the `shelf` name. The others also answer to a short alias.

| Mount | Alias | Library | What it holds |
| --- | --- | --- | --- |
| `.shelfAlgebraic` | `.algebraic` | `@ratmath/algebraic` | Exact algebraic numbers, polynomial roots and factoring, number fields, exact trigonometry |
| `.shelfAnalytic` | `.analytic` | `@ratmath/analytic` | Certified values, ranges, integrals, zeros, series, limits and differential equations |
| `.shelfLinalg` | `.matrix` | `@ratmath/linalg` | Exact linear algebra; eigenvalues as exact algebraic numbers |
| `.shelfGraphics` | `.graphics` | `@ratmath/graphics` | Certified plots, regions and curves as SVG, TikZ, PGFPlots or text |
| `.shelfStructures` | `.structures` | `@ratmath/structures` | Several-variable polynomials, Gröbner bases, groups, rings, fields and Galois theory |
| `.shelfSymbolic` | | `@ratmath/symbolic` | Verified simplification, solving, calculus and step-by-step explanations |
| `.shelfComplex` | | `@ratmath/complex` | Exact complex numbers, Möbius maps and certified complex analysis |
| `.shelfCayley` | | `@ratmath/complex/cayley` | Exact quaternions, octonions, rotations and Hurwitz integers |
| `.shelfDiscrete` | `.discrete` | `@ratmath/discrete` | Counting, graphs, games, codes, linear programs and exact series |
| `.shelfStats` | | `@ratmath/stats` | Exact probability, distributions, tests, regression and seeded simulation |
| `.shelfNumtheory` | `.numtheory` | `@ratmath/numtheory` | Primes with certificates, factoring, elliptic curves, class groups, zeta and L values |
| `.shelfLogic` | | `@ratmath/logic` | Propositional and predicate logic, proofs, circuits, automata and grammars |
| `.shelfChaos` | `.chaos` | `@ratmath/chaos` | Exact orbits, proven periodic points, fractals, cellular automata and L-systems |
| `.shelfGeo` | `.geo` | `@ratmath/geo` | Exact plane, spherical, hyperbolic, projective and finite geometry, with theorem proving |
| `.shelfFinance` | `.finance` | `@ratmath/finance` | Exact interest, annuities, bonds, loans, portfolios and scenario building blocks |

The mount names are one table, `scripts/libraries.js`.

## Use from the command line

```sh
rix --ratmath program.rix          # the bridge is found in the working directory or next to RiX
rix --ratmath=PATH program.rix     # a local checkout of this repository
```

`--ratmath` registers the fifteen plugins and loads them, so no
`.Plugin.Load` is needed. It adds about 0.15 s to startup. RiX must be on
Core 0.12.

The Shelf libraries are not on npm yet. Until they are, `package.json` here
installs them from GitHub through `overrides`, which only work in a checkout
of this repository: clone it, run `bun install`, and use `--ratmath=PATH`.
When `ratmath` is published with the libraries, the `overrides` go and
`"ratmath"` becomes an npm range (`scripts/pin.js` says how).

## Use from JavaScript

```js
import { PluginCatalog, createDefaultSystemContext, parseAndEvaluate } from "@ratmath/rix";
import { registerRatmathBridge } from "@ratmath/rix-bridge";

const catalog = new PluginCatalog();
const ids = registerRatmathBridge(catalog);   // ["ratmath-algebraic", "ratmath-analytic", ...]
const systemContext = createDefaultSystemContext({ pluginCatalog: catalog });
parseAndEvaluate(ids.map((id) => `.Plugin.Load("${id}");`).join(" ") + " .matrix.Det([[1, 2], [3, 4]])", { systemContext });
```

## How a library reads in RiX

The libraries' own documentation applies. These rules turn a JavaScript call
into a RiX one.

**Names.** A function keeps its name with a capital first letter:
`leastSquares` is `.matrix.LeastSquares`. A class with no factory function is
called by its name (`.shelfLinalg.Matrix(...)` is `new Matrix(...)`), and a
static member joins the two names: `Matrix.identity(3)` is
`.matrix.MatrixIdentity(3)`. A value such as `stats.fast` is a call with no
arguments, `.shelfStats.Fast()`. RiX does not tell `Graph` from `graph`, so
where a library has both, the function has the name and the other is
`GraphClass`, or `CONSTANTSValue` for a value.

**Help.** `.mount.Help()` lists every name. `.mount.Help("stirling1")` gives
the signature from the library's type declarations and the first line of its
documentation. `Object.Help()` lists an object's methods.

**Numbers.** RiX has one kind of exact number. A library takes a JavaScript
number in one place, a BigInt in another and a Core Rational in a third, so
each argument is converted by the type the library declares for it
(`src/manifest/`, written by `bun run generate` from each `index.d.ts`). A
fraction given where a library takes only a JavaScript number is rounded to a
double; that is the one place an exact value is not kept. Whole results
(numbers and BigInts) come back as Integers, Rationals stay Rationals.

**Intervals.** `a:b` goes in as a `RationalInterval`, or as a pair `[a, b]`
or `{ lo, hi }` where the library declares one. Intervals come back as RiX
intervals; one whose ends agree comes back as a number.

**Refinements.** Several libraries answer with a refinement: a quick float
value first, then the exact one. RiX gets the exact one.

**Doubles.** A library result that is a JavaScript double which is not a
whole number comes back as text, such as `"2.3333333333333335"`, so it cannot
be mistaken for an exact value. Passed back to a library, the text becomes the
same double again.

**Options and records.** A RiX map `{= digits=10 }` is an options object;
keys match the library's names without regard to case, and `_` means false or
absent. A plain result object is a RiX map with the library's field names
(`pValue`, not `pvalue`). Its fields read as `R[:pValue]` or as `R.PValue()`.

**Objects.** An object with methods (a matrix, a graph, a distribution, a
group) is a RiX value that prints as `{= type=Finite, text=... }` and whose
methods are called as `D.Mean()`. Properties are calls too: `P.Count()`. It
keeps working after assignment. `Object.Data()` gives its fields as plain
data. Booleans are `1` and `_`. A `Map` with text keys is a RiX map, any
other `Map` a sequence of pairs, and a `Set` a RiX set.

**Functions.** A RiX function can be passed where a library takes a callback:
`.shelfStats.Dice(2).Prob(p -> p[1] + p[2] == 7)`. A double handed to the
callback arrives as its exact value, so the RiX function computes exactly. A
function a library returns has `F.Call(...)`.

**Algebraic numbers** from any library are records such as
`{= text=√2, poly=[-2, 0, 1], at=... }` with the number's own methods
(`S.ToString(20)`), and stay exact when passed back.

**Errors** name the call: `discrete.Binomial: ...`.

## What does not cross

- **Asynchronous calls.** `ScenePNG`, `EncodePNG`, `AnimationPNG`,
  `FigurePNG` and `FramesPNG` in graphics and geo, and `Settle` on a
  refinement, return promises. RiX host calls are synchronous, so these say
  so and stop. The worker entry points (`@ratmath/linalg/worker`,
  `@ratmath/graphics/worker`) are not mounted.
- **Units.** A RiX quantity such as `3~[m]` is handed over as Core's
  `Quantity`, and no Shelf library takes one yet, so the library refuses it.
- **Formulas.** The libraries take formulas as text in their own grammar
  (`"x^2 - 2"`), not as RiX expressions. A RiX function passed where a
  library wants formula text is refused by the library.
- **Canvas drawing.** `DrawCanvas` and the other calls that take a browser
  canvas need a canvas object, which RiX does not have.
- **Entry points other than the main one.** `@ratmath/complex/cayley` is
  mounted as `.shelfCayley`, and `@ratmath/linalg/teach` is reachable as
  `.matrix.Teach()`. The low-level helper modules of algebraic
  (`@ratmath/algebraic/q` and `/complex`) are not mounted.

## Reference for the hand-tuned calls

Four libraries had hand-written RiX calls before the rest was added. They
stay as they were and take the place of the generic call of the same name.
The library's own function is still there with `Raw` added: `.matrix.Solve`
gives the solution vector, `.matrix.SolveRaw` the library's
`{ status, x, basis }`. Records from these calls have lowercase keys.

### Hand-tuned calls on `.analytic`

| Call | Result |
| --- | --- |
| `.analytic.Fn(text, {= a=1/2 })` | A callable handle. The map gives parameters, plus `variable` if it is not `x` |
| `.analytic.Fn(P)` | A handle for a one-variable RiX piecewise function |
| `.analytic.Value(F, x, {= digits=10 })` | Exact value, or a certified `RationalInterval` |
| `.analytic.Range(F, a:b)` | Certified range over the interval |
| `.analytic.Integral(F, a, b)` | Certified integral |
| `.analytic.Derivative(F)` | A handle for the symbolic derivative |
| `.analytic.Zeros(F, a:b)` | Records with `kind`, `at` (a point or a bracket), `unique` and `multiplicity` |
| `.analytic.Extrema(F, a:b)` | Records with `kind` (`max` or `min`), `at` and `value` |
| `.analytic.Breaks(F, a:b)` | For piecewise handles: `at`, `kind` (`continuous`, `jump`, ...), `value`, `left` and `right` |
| `.analytic.Formula(F)` | The formula as text |

Options use analytic's names: `digits`, `maxBits`, `tolerance`, `maxBoxes`
and `maxMs`.

### Hand-tuned calls on `.matrix` (`.shelfLinalg`)

Matrices are sequences of rows, such as `[[1, 2], [3, 4]]`, and vectors are
plain sequences. Every answer is exact.

| Call | Result |
| --- | --- |
| `Det(A)`, `Rank(A)`, `Trace(A)` | A number |
| `Solve(A, b)` | The solution when it is unique; `{= particular, basis }` when there are many; `_` when there is none |
| `Inverse(A)` | The inverse, or `_` when `A` is singular |
| `Rref(A)` | `{= matrix, pivots }`, with pivot columns counted from 1 |
| `Nullspace(A)` | A basis, as a sequence of vectors |
| `Multiply(A, B)`, `Power(A, k)` | A matrix |
| `Charpoly(A)` | Coefficients of det(xI − A), constant term first |
| `Eigenvalues(A)` | Records `{= value, multiplicity }`. Real values come first, then complex ones |
| `Eigenvectors(A)` | `{= value, multiplicity, vectors }` for rational eigenvalues |
| `LeastSquares(A, b)`, `Pseudoinverse(A)` | Exact least-squares solution and Moore–Penrose inverse |

### Hand-tuned calls on `.algebraic`

A rational result is a plain RiX number. Any other algebraic number is a
record:

```
{= text=√2, poly=[-2, 0, 1], at=181/128:1449/1024 }
```

`poly` is the minimal polynomial with the constant term first. `at` is an
enclosure; complex numbers have `re` and `im` instead. Passing the record
back to any `.algebraic` call uses the exact number. This still works after
RiX copies the record into a variable, because `poly` and the enclosure
pick out one root.

| Call | Result |
| --- | --- |
| `Sqrt(x)`, `Root(x, n)` | Exact roots of rationals or algebraic numbers |
| `Add`, `Sub`, `Mul`, `Div`, `Pow(x, k)` | Exact arithmetic |
| `Compare(a, b)` | `-1`, `0` or `1` |
| `Format(x)`, `Enclose(x, {= digits=20 })` | Exact text, or a narrow interval |
| `Roots(coefficients, {= complex=1 })` | Records `{= value, multiplicity }` |
| `Factor(coefficients)` | `{= content, factors }`, irreducible over Q |
| `MinimalPolynomial(x)` | Coefficients, constant term first |
| `CosPi(r)`, `SinPi(r)`, `TanPi(r)` | cos(πr) and the others, exactly |
| `ContinuedFraction(x, n)`, `Convergents(terms)`, `FromContinuedFraction(terms, period)` | Continued fractions |
| `FactorInteger(n)`, `Totient(n)` | `[{= prime, exponent }, ...]`, and φ(n) |

### Hand-tuned calls on `.graphics`

| Call | Result |
| --- | --- |
| `Plot(f, a:b, c:d, options)` | `f` is formula text, an `.analytic.Fn` handle, or a sequence of them |
| `Region(condition, a:b, c:d, options)` | Shades where `condition` holds, such as `"x + 2y < 3 && 0 <= x"` |
| `Curve(equation, a:b, c:d, options)` | An implicit curve, such as `"x^2 + y^2 = 4"` |

Options: `format` (`"svg"`, the default, or `"ascii"`, `"tikz"` or
`"pgfplots"`), `width` and `height` in pixels, `cols` for text,
`mode="braille"` or `"blocks"` for denser text, and `quick=1` for the fast
float sketch instead of the certified picture. Any other key is a formula
parameter, as in `{= a=2 }`.

## What translates

A RiX piecewise function translates when it has one variable and at most one
untyped integer per region, and its rules use analytic's grammar
(`+ - * / ^`, `sin`, `exp`, ...). Typed integers (`n::Natural`), neighbor
integers (`m::Odd > n`), and powers whose exponent is an integer variable,
such as `(-1)^n`, have no analytic counterpart yet, and the bridge refuses
them with a reason.

## Adding or updating a library

`scripts/libraries.js` lists the libraries and their mounts. `bun run
generate` reads each library's `index.d.ts` and writes its manifest in
`src/manifest/` and its plugin file in `plugins/`. Run it whenever a library
changes; a test fails when a library exports something the generated files
do not have. `src/library.js` is the generic bridge, and `src/curated/` holds
the hand-tuned calls.

## Tests

```sh
bun install
bun test
```

`tests/shelf-cases.json` holds README examples from all fourteen libraries as
RiX calls with the results their documentation gives.
