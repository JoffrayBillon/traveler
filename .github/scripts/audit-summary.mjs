import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const severities = ["critical", "high", "moderate", "low", "info"];

export function summarizeAudit(output, exitStatus) {
  const unavailable = {
    available: false,
    markdown:
      "## Dependency audit\n\nAudit unavailable. pnpm did not return a complete registry report.\n",
  };
  if (exitStatus !== 0 && exitStatus !== 1) return unavailable;
  let report;
  try {
    report = JSON.parse(output);
  } catch {
    return unavailable;
  }
  const advisories = report?.advisories;
  const counts = report?.metadata?.vulnerabilities;
  if (
    !advisories ||
    typeof advisories !== "object" ||
    Array.isArray(advisories) ||
    !counts
  ) {
    return unavailable;
  }

  const findings = Object.values(advisories);
  if (
    !severities.every(
      (severity) =>
        Number.isSafeInteger(counts[severity]) && counts[severity] >= 0,
    )
  ) {
    return unavailable;
  }
  const total = severities.reduce((sum, severity) => sum + counts[severity], 0);
  if (
    (exitStatus === 1 && total === 0) ||
    (total > 0 && findings.length === 0)
  ) {
    return unavailable;
  }
  if (total === 0) {
    return {
      available: true,
      markdown: "## Dependency audit\n\nNo vulnerabilities reported.\n",
    };
  }

  const rows = findings
    .filter((finding) => severities.includes(finding?.severity))
    .sort(
      (a, b) => severities.indexOf(a.severity) - severities.indexOf(b.severity),
    )
    .map(({ severity, module_name: name, github_advisory_id: id }) => {
      const pkg = /^[a-z0-9_@/.-]+$/i.test(name ?? "")
        ? name
        : "Unknown package";
      const ghsa = /^GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/i.test(id ?? "")
        ? id
        : "Unavailable";
      return ["|", severity, "|", pkg, "|", ghsa, "|"].join(" ");
    });
  if (rows.length !== findings.length || findings.length !== total)
    return unavailable;
  return {
    available: true,
    markdown: [
      "## Dependency audit",
      "",
      "Registry report received. Findings are informational.",
      "",
      "| Severity | Package | GHSA |",
      "| --- | --- | --- |",
      ...rows,
      "",
    ].join("\n"),
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [, , reportPath, status] = process.argv;
  const summary = summarizeAudit(
    readFileSync(reportPath, "utf8"),
    Number(status),
  );
  process.stdout.write(summary.markdown);
  if (!summary.available) process.exitCode = 1;
}
