# @ratmath/rix-bridge

Lets RiX programs use the RatMath Shelf: the fourteen ratmath JavaScript
libraries, about 1,850 functions and classes. RiX itself depends only on
`@ratmath/core`. This package depends on the libraries and translates values
both ways. A program opts in with one flag, so RiX stays independent of them.

```rix
.shelf.stats.Dice(2).Prob(p -> p[1] + p[2] == 7)              ## 1/6
.shelf.numtheory.FormatFactors(.shelf.numtheory.Factor(2^64 + 1))         ## 274177 · 67280421310721
.shelf.symbolic.Integrate("x*exp(x)")[:text]                   ## x*exp(x) - exp(x) + C   (proven: ...)
G := .shelf.structures.Symmetric(4);
G.ClassEquation()[:text]                                      ## 24 = 1 + 3 + 6 + 6 + 8
T := .shelf.geo.Triangle([0, 0], [4, 0], [1, 3]);
T.Circumcenter()[:text]                                       ## (2, 1)
.shelf.linalg.Solve([[2, 1], [1, 3]], [1, 2])                       ## [1/5, 3/5]
```

## One mount: `.shelf`

The plugin mounts one name, `.shelf`, and each library is a collection inside
it under its own name. RiX has its own `.linalg`, `.stats`, `.complex`,
`.logic` and `.symbolic`; under `.shelf` nothing collides, and RiX's own
plugins stay as they are.

| Collection | Library | What it holds |
| --- | --- | --- |
| `.shelf.algebraic` | `@ratmath/algebraic` | Exact algebraic numbers, polynomial roots and factoring, number fields, exact trigonometry |
| `.shelf.analytic` | `@ratmath/analytic` | Certified values, ranges, integrals, zeros, series, limits and differential equations |
| `.shelf.linalg` | `@ratmath/linalg` | Exact linear algebra; eigenvalues as exact algebraic numbers |
| `.shelf.graphics` | `@ratmath/graphics` | Certified plots, regions and curves as SVG, TikZ, PGFPlots or text |
| `.shelf.structures` | `@ratmath/structures` | Several-variable polynomials, Gröbner bases, groups, rings, fields and Galois theory |
| `.shelf.symbolic` | `@ratmath/symbolic` | Verified simplification, solving, calculus and step-by-step explanations |
| `.shelf.complex` | `@ratmath/complex` | Exact complex numbers, quaternions, octonions, Möbius maps and certified complex analysis |
| `.shelf.cayley` | `ratmath/complex/cayley` | Exact quaternions, octonions, Cayley–Dickson algebras, rotations and Hurwitz integers |
| `.shelf.discrete` | `@ratmath/discrete` | Counting, graphs, games, codes, linear programs and exact series |
| `.shelf.stats` | `@ratmath/stats` | Exact probability, distributions, tests, regression and seeded simulation |
| `.shelf.numtheory` | `@ratmath/numtheory` | Primes with certificates, factoring, elliptic curves, class groups, zeta and L values |
| `.shelf.logic` | `@ratmath/logic` | Propositional and predicate logic, proofs, circuits, automata and grammars |
| `.shelf.chaos` | `@ratmath/chaos` | Exact orbits, proven periodic points, fractals, cellular automata and L-systems |
| `.shelf.geo` | `@ratmath/geo` | Exact plane, spherical, hyperbolic, projective and finite geometry, with theorem proving |
| `.shelf.finance` | `@ratmath/finance` | Exact interest, annuities, bonds, loans, portfolios and scenario building blocks |

A collection is a value, so it can be given a short name:

```rix
L := .shelf.linalg;
L.Det([[1, 2], [3, 4]])                                       ## -2
```

`.shelf.Help()` lists the libraries, `.shelf.Loaded()` the ones loaded so
far, and `.shelf.Load("linalg", "geo")` loads some ahead of use.

**Loaded on first use.** Loading the plugin loads no library. Each collection
knows the names of its calls, so RiX can check `.shelf.linalg.Det` when it
reads a program, and the library itself is loaded the first time one of its
calls runs (about 30 ms for linalg). A program that uses two libraries loads
two.

Nested paths such as `.shelf.linalg.Det(A)` need a RiX that reads system
members more than one level deep (ratmath/rix#10 and later).

## Use from the command line

```sh
rix --ratmath program.rix          # the bridge is found in the working directory or next to RiX
rix --ratmath=PATH program.rix     # a local checkout of this repository
```

`--ratmath` registers the plugin and loads it, so no `.Plugin.Load` is
needed. RiX must be 0.2 or later (nested system paths, Core 0.12).

RiX 0.2 depends on this package, so `npm install @ratmath/rix` brings the
bridge and the libraries (through the `ratmath` package, 0.12 and later) with
it; nothing loads until a program asks. On its own, `npm install
@ratmath/rix-bridge` next to your programs works too, and `--ratmath=PATH`
points at a local checkout.

Publishing: publish this package before the RiX release that depends on it.

## Use from JavaScript

```js
import { PluginCatalog, createDefaultSystemContext, parseAndEvaluate } from "@ratmath/rix";
import { registerRatmathBridge } from "@ratmath/rix-bridge";

const catalog = new PluginCatalog();
registerRatmathBridge(catalog);               // ["ratmath-shelf"]
const systemContext = createDefaultSystemContext({ pluginCatalog: catalog });
parseAndEvaluate('.Plugin.Load("ratmath-shelf"); .shelf.linalg.Det([[1, 2], [3, 4]])', { systemContext });
```

The plugin requires RiX's `float` plugin (`rix.float@2`), which the catalog
loads with it.

## Use in a browser

Node and Bun load a library in the middle of a call. A browser cannot, so a
browser host loads what a program names before it runs the program. Nothing
is fetched until a program asks for the plugin, so plain RiX stays plain:

```js
import { registerShelf, preloadShelf, shelfLibrariesIn } from "@ratmath/rix-bridge/browser";

registerShelf(catalog);                              // known to the catalog; nothing loaded
// before each evaluation:
await preloadShelf(shelfLibrariesIn(source));        // fetches only the libraries the source names
```

A host that should not fetch even this package until a program asks for it
imports it on demand and does both steps at once:

```js
if (/\.shelf\b|ratmath-shelf/.test(source)) {
    const { prepareShelf } = await import("@ratmath/rix-bridge/browser");
    await prepareShelf(catalog, source);              // register (once) + preload what the source names
    // then, the first time: .Plugin.Load("ratmath-shelf")
}
```

`shelfLibrariesIn` finds `.shelf.<library>` and `.shelf.Load("...")` in the
source. Each library is a separate `import()` in `src/loaders.js`, so a
bundler puts each in its own file. A call into a library that was not
preloaded says so and names the library.

## How a library reads in RiX

The libraries' own documentation applies. These rules turn a JavaScript call
into a RiX one.

**Names.** A function keeps its name with a capital first letter:
`leastSquares` is `.shelf.linalg.LeastSquares`. A class with no factory
function is called by its name (`.shelf.linalg.Matrix(...)` is
`new Matrix(...)`), and a static member joins the two names:
`Matrix.identity(3)` is `.shelf.linalg.MatrixIdentity(3)`. A value such as
`stats.fast` is a call with no arguments, `.shelf.stats.Fast()`. RiX does not
tell `Graph` from `graph`, so where a library has both, the function has the
name and the other is `GraphClass`, or `CONSTANTSValue` for a value. This is
RiX's own convention: a capital first letter is something to call, a
lowercase first letter (a library, a field of a record) is a value.

**Help.** `.shelf.stats.Help()` lists every name without loading the library.
`.shelf.discrete.Help("stirling1")` gives the signature from the library's
type declarations and the first line of its documentation. `Object.Help()`
lists an object's methods.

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
value first, then the exact one. `.shelf.linalg.Det(A)` gives the exact one.
Each such call has a second form with `Quick` added, `.shelf.linalg.DetQuick(A)`,
which gives the float preview and does not compute the exact answer. Methods
of objects have the same pair.

**Doubles.** A library result that is a JavaScript double which is not a
whole number comes back as a RiX float (the `float` plugin's IEEE-754 value),
so it prints as `2.3333333333333335`, cannot be mistaken for an exact value,
and works with `.float`. RiX adds two floats but refuses a float plus an exact
number; that is RiX's rule, not the bridge's. A float passed to a library goes
in as the same double, or as the exact value of that double where the library
takes an exact number.

**Reals known by refinement.** RiX's oracles, Cauchy reals and its other real
types share one protocol: a value answers `NumericsCapabilities()` and
`Refine(request)` with a certified rational enclosure. The bridge speaks it
both ways. Going in, such a real is passed as a certified enclosure where the
library takes an interval, and as the double at the centre of a narrow
enclosure where it takes a double. Where the library needs an exact rational
the real is refused, because no rational is that real. Coming out, a real
algebraic number from any library answers the same two calls, so
`.oracle.From(.shelf.algebraic.Sqrt(2))` is an oracle and can be computed
with. The types need no special loading: the bridge asks the value, so any
plugin that follows the protocol works.

**Options and records.** A RiX map `{= digits=10 }` is an options object;
keys match the library's names without regard to case, and `_` means false or
absent. A plain result object is a RiX map with the library's field names
as the library spells them (`pValue`, not `pvalue`), in the hand-tuned calls
too. Its fields read as `R[:pValue]` or as `R.PValue()`.

**Objects.** An object with methods (a matrix, a graph, a distribution, a
group) is a RiX value that prints as `{= type=Finite, text=... }` and whose
methods are called as `D.Mean()`. Properties are calls too: `P.Count()`. It
keeps working after assignment. `Object.Data()` gives its fields as plain
data. Booleans are `1` and `_`. A `Map` with text keys is a RiX map, any
other `Map` a sequence of pairs, and a `Set` a RiX set.

**Functions.** A RiX function can be passed where a library takes a callback:
`.shelf.stats.Dice(2).Prob(p -> p[1] + p[2] == 7)`. A double handed to the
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
  its own collection, `.shelf.cayley`, and `@ratmath/linalg/teach` is reachable as
  `.shelf.linalg.Teach()`. The low-level helper modules of algebraic
  (`@ratmath/algebraic/q` and `/complex`) are not mounted.

## Reference for the hand-tuned calls

Four libraries had hand-written RiX calls before the rest was added. They
stay as they were and take the place of the generic call of the same name.
The library's own function is still there with `Raw` added: `.shelf.linalg.Solve`
gives the solution vector, `.shelf.linalg.SolveRaw` the library's
`{ status, x, basis }`.

### Hand-tuned calls on `.shelf.analytic`

| Call | Result |
| --- | --- |
| `.shelf.analytic.Fn(text, {= a=1/2 })` | A callable handle. The map gives parameters, plus `variable` if it is not `x` |
| `.shelf.analytic.Fn(P)` | A handle for a one-variable RiX piecewise function |
| `.shelf.analytic.Value(F, x, {= digits=10 })` | Exact value, or a certified `RationalInterval` |
| `.shelf.analytic.Range(F, a:b)` | Certified range over the interval |
| `.shelf.analytic.Integral(F, a, b)` | Certified integral |
| `.shelf.analytic.Derivative(F)` | A handle for the symbolic derivative |
| `.shelf.analytic.Zeros(F, a:b)` | Records with `kind`, `at` (a point or a bracket), `unique` and `multiplicity` |
| `.shelf.analytic.Extrema(F, a:b)` | Records with `kind` (`max` or `min`), `at` and `value` |
| `.shelf.analytic.Breaks(F, a:b)` | For piecewise handles: `at`, `kind` (`continuous`, `jump`, ...), `value`, `left` and `right` |
| `.shelf.analytic.Formula(F)` | The formula as text |

Options use analytic's names: `digits`, `maxBits`, `tolerance`, `maxBoxes`
and `maxMs`.

### Hand-tuned calls on `.shelf.linalg`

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

### Hand-tuned calls on `.shelf.algebraic`

A rational result is a plain RiX number. Any other algebraic number is a
record:

```
{= text=√2, poly=[-2, 0, 1], at=181/128:1449/1024 }
```

`poly` is the minimal polynomial with the constant term first. `at` is an
enclosure; complex numbers have `re` and `im` instead. Passing the record
back to any `.shelf.algebraic` call uses the exact number. This still works after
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

### Hand-tuned calls on `.shelf.graphics`

| Call | Result |
| --- | --- |
| `Plot(f, a:b, c:d, options)` | `f` is formula text, an `.shelf.analytic.Fn` handle, or a sequence of them |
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

`src/libraries.js` lists the libraries. `bun run generate` reads each
library's `index.d.ts` and writes its manifest in `src/manifest/`, the names
of all calls in `src/manifest/names.json`, the loaders in `src/loaders.js`
and the plugin file in `plugins/shelf/`. Run it whenever a library changes;
a test fails when a library exports something the generated files do not
have. `src/library.js` is the generic bridge, `src/shelf.js` the mount and
the loading, `src/reals.js` the refinement protocol, and `src/curated/` holds
the hand-tuned calls.

## Tests

```sh
bun install
bun test
```

`tests/shelf-cases.json` holds README examples from all fourteen libraries as
RiX calls with the results their documentation gives.
