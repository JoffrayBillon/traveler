import { execFileSync } from "node:child_process";

execFileSync("git", ["fetch", "--no-tags", "origin", "refs/heads/main"], {
  stdio: "inherit",
});
const currentMain = execFileSync("git", ["rev-parse", "FETCH_HEAD"], {
  encoding: "utf8",
}).trim();

if (currentMain !== process.argv[2]) {
  console.error("Refusing stale deployment: main is now %s.", currentMain);
  process.exitCode = 1;
}
