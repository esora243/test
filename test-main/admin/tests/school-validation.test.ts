import assert from "node:assert/strict";
import test from "node:test";
import { assertOrderedDateRange } from "../lib/date-range";

test("pickSyllabusPagePatch accepts ordered date ranges", () => {
  assert.doesNotThrow(() => assertOrderedDateRange("2026-04-01", "2026-09-30", "Effective start date", "Effective end date"));
});

test("pickSyllabusPagePatch rejects reversed date ranges", () => {
  assert.throws(
    () => assertOrderedDateRange("2026-10-01", "2026-09-30", "Effective start date", "Effective end date"),
    (error) => error instanceof Error && error.message.includes("must be on or before"),
  );
});
