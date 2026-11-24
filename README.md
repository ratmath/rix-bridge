# @ratmath/rix-bridge

Lets RiX programs use the ratmath JavaScript libraries. RiX itself depends
only on `@ratmath/core`. This package depends on the libraries and
translates values both ways. A program opts in with one flag, so RiX stays
independent of them.

| Mount | Library | What it adds |
| --- | --- | --- |
| `.analytic` | `@ratmath/analytic` | Certified values, ranges, integrals, derivatives, zeros, extrema and breaks, for formulas and RiX piecewise functions |
| `.matrix` | `@ratmath/linalg` | Exact determinants, solves, inverses, row reduction, null spaces, and eigenvalues as exact algebraic numbers |
| `.algebraic` | `@ratmath/algebraic` | Exact algebraic numbers (`√2`, `(1 + √5)/4`), polynomial roots and factoring, exact trigonometry, continued fractions, integer factoring |
| `.graphics` | `@ratmath/graphics` | Certified plots, shaded regions and implicit curves, as SVG, TikZ, PGFPlots or text |

The linear algebra mount is `.matrix` because RiX's own pure-RiX plugin
already uses `.linalg`.

## Use from the command line

```sh
npm install github:ratmath/rix-bridge     # next to your RiX programs
rix --ratmath program.rix
```

`--ratmath` finds the bridge in the working directory or next to the RiX
install. It registers the four plugins and loads them, so no
`.Plugin.Load` is needed. For a local checkout, use `--ratmath=PATH`. The
flag needs a RiX new enough to have it, on Core 0.9.

The libraries are not on npm yet. `@ratmath/linalg` asks for
`@ratmath/algebraic` and `@ratmath/graphics` asks for `@ratmath/analytic`
by registry name, so a plain `npm install` of the bridge fails until those
two are published. Until then, use checkouts side by side and
`--ratmath=PATH`.

```rix
A := [[2, 1], [1, 3]];
.matrix.Det(A)                                  ## 5
.matrix.Solve(A, [1, 2])                        ## [1/5, 3/5]
e := .matrix.Eigenvalues(A);
e[1][:value][:text]                             ## (5 − √5)/2
.algebraic.Mul(e[1][:value], e[2][:value])      ## 5, exactly

r := .algebraic.Sqrt(2);
.algebraic.Format(.algebraic.Pow(.algebraic.Add(r, 1), 2))   ## 3 + 2√2
.algebraic.CosPi(1/5)[:text]                    ## (1 + √5)/4

F := .analytic.Fn("x^2 - 2");
.analytic.Zeros(F, 0:2)[1][:at]                 ## a certified bracket around √2
.analytic.Integral(.analytic.Fn("sin(x)/x"), 1, 2)

Saw := {?: /x; n/ n:x:!n+1 ? x - n };
.analytic.Integral(.analytic.Fn(Saw), 0, 3)     ## 3/2

.graphics.Plot(F, -2:2, -3:3, {= format="ascii" })
.graphics.Region("x + 2y < 3 && 0 <= x && 0 <= y", -1:4, -1:3)   ## SVG text
```

A handle made by `.analytic.Fn` is callable (`F(1/2)`) and returns the
certified value. Give handles names that start with a capital letter,
because RiX reads `f(2)` as multiplication.

## Use from JavaScript

```js
import { PluginCatalog, createDefaultSystemContext, parseAndEvaluate } from "@ratmath/rix";
import { registerRatmathBridge } from "@ratmath/rix-bridge";

const catalog = new PluginCatalog();
const ids = registerRatmathBridge(catalog);   // ["ratmath-analytic", "ratmath-linalg", ...]
const systemContext = createDefaultSystemContext({ pluginCatalog: catalog });
parseAndEvaluate(ids.map((id) => `.Plugin.Load("${id}");`).join(" ") + " .matrix.Det([[1, 2], [3, 4]])", { systemContext });
```

## Reference

### `.analytic`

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

### `.matrix`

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

### `.algebraic`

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

### `.graphics`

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

## Values across the boundary

The libraries take exact numbers through numerator and denominator, never
through `instanceof`. This gives correct values even when a library and RiX
load two different copies of Core. Library records become RiX maps with
lowercase keys, arrays become sequences, and booleans become `1` or `_`.

## Adding a library

Each library gets one host plugin under `plugins/<name>/`, with a
`.plugin.rix.js` header and an `install` function, listed in `bridgePlugins`
in `index.js`. `src/host.js` builds the RiX collection from a table of
helpers.

## Tests

```sh
bun install
bun test
```
