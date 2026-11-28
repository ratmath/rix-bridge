import { describe, expect, test } from "bun:test";
import cases from "./shelf-cases.json" with { type: "json" };
import { session } from "./session.js";

// Each library's README examples, run from RiX. The expected text is what the
// libraries' own documentation gives for the same calls in JavaScript.
for (const [library, rows] of Object.entries(cases)) {
    describe(`${library} from RiX`, () => {
        const rix = session();
        for (const [code, expected] of rows) {
            test(code.length > 90 ? `${code.slice(0, 87)}...` : code, () => {
                expect(rix(code)).toBe(expected);
            });
        }
    });
}
