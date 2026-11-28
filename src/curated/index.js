/**
 * Hand-tuned calls. Each entry replaces the generic call of the same name
 * where the generic result reads poorly in RiX: matrices as plain rows,
 * algebraic numbers as exact records, plots as text. The library's own
 * function stays reachable under the same name with `Raw` appended.
 */

import { HELPERS as analytic, setup as analyticSetup } from "./analytic.js";
import { HELPERS as linalg } from "./linalg.js";
import { HELPERS as algebraic } from "./algebraic.js";
import { HELPERS as graphics } from "./graphics.js";

export const curated = {
    analytic: { helpers: analytic, setup: analyticSetup },
    linalg: { helpers: linalg },
    algebraic: { helpers: algebraic },
    graphics: { helpers: graphics },
};
