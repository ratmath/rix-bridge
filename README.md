# @ratmath/rix-bridge

Host plugins that let RiX programs use the ratmath JavaScript libraries.
RiX itself depends only on `@ratmath/core`; this package depends on the
libraries and translates values both ways, so a program opts in by loading a
plugin and RiX stays independent.

| Plugin id | Mount | Library | What it adds |
| --- | --- | --- | --- |
| `ratmath-analytic` | `.analytic` | `@ratmath/analytic` | Certified values, ranges, integrals, derivatives, zeros, extrema and breaks for formulas and RiX piecewise functions |

## Use from the command line

Install the package next to your RiX programs, then trust it with
`--host-module` (a RiX new enough to have that flag, on Core 0.9):

```sh
npm install github:ratmath/rix-bridge
rix --host-module=@ratmath/rix-bridge --plugin=ratmath-analytic program.rix
```

```rix
F := .analytic.Fn("sin(x)/x");
.analytic.Value(F, 1, {= digits=12 })      ## a certified RationalInterval
.analytic.Integral(F, 1, 2)
.analytic.Zeros(.analytic.Fn("x^2 - 2"), 0:2)[1][:at]   ## a bracket around sqrt(2)

Saw := {?: /x; n/ n:x:!n+1 ? x - n };
S := .analytic.Fn(Saw);                    ## a RiX piecewise function, translated
.analytic.Integral(S, 0, 3)                ## 3/2
```

A handle made by `.analytic.Fn` is callable (`F(1/2)`), and returns the
certified value. Name handles with a capital letter, since `f(2)` in RiX is
multiplication.

## Use from JavaScript

```js
import { PluginCatalog, createDefaultSystemContext, parseAndEvaluate } from "@ratmath/rix";
import { registerRatmathBridge } from "@ratmath/rix-bridge";

const catalog = registerRatmathBridge(new PluginCatalog());
const systemContext = createDefaultSystemContext({ pluginCatalog: catalog });
parseAndEvaluate('.Plugin.Load("ratmath-analytic"); .analytic.Integral(.analytic.Fn("x^2"), 0, 1)', { systemContext });
```

## `.analytic` reference

| Call | Result |
| --- | --- |
| `.analytic.Fn(text, {= a=1/2 })` | A callable handle; the map gives parameters, and `variable` if it is not `x` |
| `.analytic.Fn(P)` | A handle for a one-variable RiX piecewise function |
| `.analytic.Value(F, x, {= digits=10 })` | Exact value, or a certified `RationalInterval` |
| `.analytic.Range(F, a:b)` | Certified range over the interval |
| `.analytic.Integral(F, a, b)` | Certified integral |
| `.analytic.Derivative(F)` | A handle for the symbolic derivative |
| `.analytic.Zeros(F, a:b)` | Records with `kind`, `at` (point or bracket), `unique`, `multiplicity` |
| `.analytic.Extrema(F, a:b)` | Records with `kind` (`max` or `min`), `at`, `value` |
| `.analytic.Breaks(F, a:b)` | For piecewise handles: `at`, `kind` (`continuous`, `jump`, ...), `value`, `left`, `right` |
| `.analytic.Formula(F)` | The formula as text |

Options use analytic's names (`digits`, `maxBits`, `tolerance`, `maxBoxes`,
`maxMs`).

## What translates

A RiX piecewise function translates when it has one variable and at most one
untyped integer per region, and its rules use analytic's grammar
(`+ - * / ^`, `sin`, `exp`, ...). Typed integers (`n::Natural`), neighbor
integers (`m::Odd > n`) and powers with an integer exponent variable such as
`(-1)^n` have no analytic counterpart yet, and are refused with a reason.

## Values across the boundary

RiX on Core 0.9 and the libraries share one Core instance, so exact numbers
pass unchanged. The converters in `src/convert.js` still go through numerator
and denominator, so a second Core copy gives correct values rather than
failed `instanceof` checks. Library records become RiX maps with lowercase
keys, arrays become sequences, and booleans become `1` or `_`.

## Adding a library

Each library gets one host plugin under `plugins/<name>/`, with a
`.plugin.rix.js` header and an `install` function, listed in `bridgePlugins`
in `index.js`. Planned next: `@ratmath/linalg` (exact solve, eigenvalues as
algebraic numbers), `@ratmath/algebraic` (real algebraic numbers), and
`@ratmath/graphics` (plots and certified regions).

## Tests

```sh
bun install
bun test
```
