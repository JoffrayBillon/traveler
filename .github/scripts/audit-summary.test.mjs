import assert from "node:assert/strict";
import { test } from "node:test";
import { summarizeAudit } from "./audit-summary.mjs";

const counts = { info: 0, low: 0, moderate: 0, high: 0, critical: 0 };
function report(advisories = {}, vulnerabilities = counts) {
  return JSON.stringify({ advisories, metadata: { vulnerabilities } });
}

test("reports a completed audit without findings", () => {
  assert.match(
    summarizeAudit(report(), 0).markdown,
    /No vulnerabilities reported/,
  );
});

test("reports package and GHSA for a high advisory", () => {
  const result = summarizeAudit(
    report(
      {
        123: {
          module_name: "@fixture/http",
          severity: "high",
          github_advisory_id: "GHSA-1234-5678-9abc",
        },
      },
      { ...counts, high: 1 },
    ),
    1,
  );
  assert.equal(result.available, true);
  assert.match(
    result.markdown,
    /\| high \| @fixture\/http \| GHSA-1234-5678-9abc \|/,
  );
});

test("a registry error or incomplete response cannot appear as zero findings", () => {
  for (const [body, status] of [
    ['{"error":{"code":"ECONNRESET"}}', 1],
    ["", 1],
    [report(), 1],
    [report({}, { ...counts, high: 1 }), 1],
  ]) {
    const result = summarizeAudit(body, status);
    assert.equal(result.available, false);
    assert.match(result.markdown, /Audit unavailable/);
    assert.doesNotMatch(result.markdown, /No vulnerabilities reported/);
  }
});
