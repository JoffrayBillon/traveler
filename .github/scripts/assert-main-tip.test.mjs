import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("the production job checks main before migration and again before deploy", () => {
  const workflow = readFileSync(
    new URL("../workflows/deploy.yml", import.meta.url),
    "utf8",
  );
  const guard = 'run: node .github/scripts/assert-main-tip.mjs "$DEPLOY_SHA"';
  const migration = workflow.indexOf("db:migrate");
  const deploy = workflow.indexOf(
    "run: node .github/scripts/deploy-vercel-git-ref.mjs",
  );
  const before = workflow.indexOf(guard);
  const after = workflow.lastIndexOf(guard);
  assert.ok(
    before >= 0 && before < migration && migration < after && after < deploy,
  );
});

test("a stale commit is rejected against a disposable Git remote", () => {
  const directory = mkdtempSync(join(tmpdir(), "traveler-main-tip-"));
  const git = (...args) =>
    execFileSync("git", args, { cwd: directory, encoding: "utf8" }).trim();
  try {
    git("init", "--initial-branch=main");
    git(
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.test",
      "-c",
      "commit.gpgsign=false",
      "-c",
      ["core.hooksPath", join(directory, "hooks-disabled")].join("="),
      "commit",
      "--allow-empty",
      "-m",
      "fixture",
    );
    git("remote", "add", "origin", ".");
    const sha = git("rev-parse", "HEAD");
    const guard = fileURLToPath(
      new URL("./assert-main-tip.mjs", import.meta.url),
    );
    const verify = (expectedSha) =>
      spawnSync(process.execPath, [guard, expectedSha], {
        cwd: directory,
        encoding: "utf8",
      });
    assert.equal(verify(sha).status, 0);
    const stale = verify("0".repeat(40));
    assert.equal(stale.status, 1);
    assert.match(stale.stderr, /Refusing stale deployment: main is now/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
