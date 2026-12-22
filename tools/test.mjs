// Runs every check after a build: the rules engine's tests, each site's network check, and
// each site's tests with the real runtime and a scripted model.
// Run: node tools/build.mjs && node tools/test.mjs [--out dist/local]
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// A clone of github.com/cognizant-ai-labs/agentic-web next to this repository.
const DEFAULT_SKILL = resolve(ROOT, "..", "agentic-web", "skills", "agentify-website");

/**
 * Runs the checks and reports each one.
 */
class TestRun {
  /**
   * :param args: The command-line arguments.
   */
  constructor(args) {
    const option = (name, fallback) => {
      const index = args.indexOf(name);
      return index >= 0 ? args[index + 1] : fallback;
    };
    this.out = resolve(ROOT, option("--out", "dist/local"));
    this.skill = resolve(option("--skill", process.env.SKILL_DIR || DEFAULT_SKILL));
    this.failed = [];
  }

  /**
   * Run one command and note whether it passed.
   *
   * :param label: What the command checks.
   * :param command: The program.
   * :param args: Its arguments.
   */
  run(label, command, args) {
    const result = spawnSync(command, args, { cwd: ROOT, encoding: "utf8" });
    const output = `${result.stdout}${result.stderr}`;
    const counts = output.match(/^# (pass|fail) \d+$/gm) || [];
    const passed = result.status === 0;
    console.log(`${passed ? "PASS" : "FAIL"}  ${label}${counts.length ? `  (${counts.map((line) => line.slice(2)).join(", ")})` : ""}`);
    if (!passed) {
      this.failed.push(label);
      console.log(output.split("\n").filter((line) => /not ok|error|Error/.test(line)).slice(0, 12).join("\n"));
    }
  }

  /**
   * Every built site: Engawa and each town.
   *
   * :return: [label, folder, network name] for each site.
   */
  sites() {
    const sites = [["Engawa", join(this.out, "hub"), "engawa"]];
    const towns = join(this.out, "towns");
    const folders = existsSync(towns) ? readdirSync(towns, { withFileTypes: true }).filter((entry) => entry.isDirectory()) : [];
    for (const id of folders.map((entry) => entry.name).sort()) {
      const site = JSON.parse(readFileSync(join(towns, id, "tests", "site.json"), "utf8"));
      sites.push([id, join(towns, id), site.network]);
    }
    return sites;
  }

  /**
   * Run every check.
   *
   * :return: The exit code.
   */
  main() {
    this.run("rules engine", process.execPath, ["--test", "tests/*.test.mjs"]);
    for (const [label, dir, network] of this.sites()) {
      this.run(`${label}: network and manifest`, process.execPath, [
        join(this.skill, "scripts", "build_network.mjs"),
        join(dir, `${network}.hocon`),
        "--manifest",
        join(dir, "agent-manifest.json"),
        "--check",
      ]);
      this.run(`${label}: site tests`, process.execPath, ["--test", join(dir, "tests", "*.test.mjs")]);
    }
    console.log(this.failed.length ? `${this.failed.length} failed: ${this.failed.join("; ")}` : "All checks passed.");
    return this.failed.length ? 1 : 0;
  }
}

process.exitCode = new TestRun(process.argv.slice(2)).main();
