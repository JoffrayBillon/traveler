import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function assessProductionAudit(output, exitStatus) {
  const unavailable = {
    ok: false,
    message:
      "Production dependency audit unavailable: pnpm did not return a usable registry response.",
  };
  if (exitStatus !== 0 && exitStatus !== 1) return unavailable;
  let result;
  try {
    result = JSON.parse(output);
  } catch {
    return unavailable;
  }
  const counts = result?.metadata?.vulnerabilities;
  const advisories = result?.advisories;
  if (
    !counts ||
    !advisories ||
    typeof advisories !== "object" ||
    Array.isArray(advisories)
  )
    return unavailable;
  const findings = Object.values(advisories);
  const urgent = findings.filter(
    (entry) => entry?.severity === "critical" || entry?.severity === "high",
  );
  if (urgent.length > 0) {
    return {
      ok: false,
      message:
        "Production dependency audit blocked: " +
        urgent.length +
        " high or critical advisories. See Dependency audit for the full list.",
    };
  }
  if (exitStatus !== 0 || counts.high !== 0 || counts.critical !== 0)
    return unavailable;
  return {
    ok: true,
    message: findings.length
      ? "No high or critical production advisories. Lower-severity findings remain visible in Dependency audit."
      : "No production advisories reported.",
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [, , path, status] = process.argv;
  const result = assessProductionAudit(
    readFileSync(path, "utf8"),
    Number(status),
  );
  console.log(result.message);
  if (!result.ok) process.exitCode = 1;
}
