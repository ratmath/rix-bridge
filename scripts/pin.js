/**
 * Until the Shelf libraries and the `ratmath` package that gathers them are on
 * npm, this package installs them from GitHub. `overrides` in package.json
 * names one commit of each, and this script moves those to the newest commits.
 *
 *   bun scripts/pin.js && bun install && bun run generate && bun test
 *
 * Once `ratmath` is published with the libraries: delete `overrides`, set
 * "ratmath" to its npm range, and delete this file.
 */

import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const LIBRARIES = "algebraic analytic linalg graphics structures symbolic complex discrete stats numtheory logic chaos geo finance".split(" ");
// The draft of ratmath/shelf that includes the libraries (ratmath/shelf pull request 8).
const AGGREGATE_BRANCH = "claude/project-thread-hx95jn";

const head = (repo, branch) => execSync(`git ls-remote https://github.com/ratmath/${repo} refs/heads/${branch}`, { encoding: "utf8" }).split("\t")[0].slice(0, 10);

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
pkg.dependencies.ratmath = `github:ratmath/shelf#${head("shelf", AGGREGATE_BRANCH)}`;
pkg.devDependencies["@ratmath/rix"] = `github:ratmath/rix#${head("rix", "main")}`;
pkg.overrides = { "@ratmath/core": "^0.12.0" };
for (const library of LIBRARIES) pkg.overrides[`@ratmath/${library}`] = `github:ratmath/${library}#${head(library, "main")}`;
writeFileSync("package.json", `${JSON.stringify(pkg, null, 2)}\n`);
console.log(pkg.overrides);
