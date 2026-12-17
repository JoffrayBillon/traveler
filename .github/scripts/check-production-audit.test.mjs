import assert from "node:assert/strict";
import { test } from "node:test";
import { assessProductionAudit } from "./check-production-audit.mjs";

const report = (severity) =>
  JSON.stringify({
    advisories: { fixture: { module_name: "example-package", severity } },
    metadata: {
      vulnerabilities: { high: severity === "high" ? 1 : 0, critical: 0 },
    },
  });
test("blocks an unaccepted production advisory rated high", () => {
  const result = assessProductionAudit(report("high"), 1);
  assert.equal(result.ok, false);
  assert.match(result.message, /blocked/);
});
test("permits low advisories and points to the informative report", () => {
  const result = assessProductionAudit(report("low"), 0);
  assert.equal(result.ok, true);
  assert.match(result.message, /Lower-severity findings remain visible/);
});
test("gives a separate diagnostic for registry unavailability", () => {
  const result = assessProductionAudit('{"error":{"code":"ECONNRESET"}}', 1);
  assert.equal(result.ok, false);
  assert.match(result.message, /unavailable/);
});
