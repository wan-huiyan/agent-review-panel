/**
 * Tests for the planted-fault benchmark: the key matches the documents, nothing a reviewer
 * receives hints at the exercise, the scorer counts correctly and refuses bad input, and
 * prepare.mjs builds isolated run folders. No model is called.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(HERE, p), "utf-8");
const KEY = JSON.parse(read("key/answer-key.json")).documents;
const HINTS = /plant|seeded|injected fault|deliberate|answer.?key|benchmark|non-fault|grad(e|ing)\b/i;

describe("benchmark: key and documents", () => {
  it("has five documents, each with 4 to 6 faults and 2 non-faults", () => {
    assert.equal(Object.keys(KEY).length, 5);
    for (const [name, doc] of Object.entries(KEY)) {
      assert.ok(doc.faults.length >= 4 && doc.faults.length <= 6, `${name}: ${doc.faults.length} faults`);
      assert.equal(doc.non_faults.length, 2, name);
    }
  });

  it("quotes text that is really in each document, under unique ids", () => {
    const ids = new Set();
    for (const [name, doc] of Object.entries(KEY)) {
      const text = read(`documents/${doc.file}`);
      for (const item of [...doc.faults, ...doc.non_faults]) {
        assert.ok(text.includes(item.quote), `${item.id}: quote not found in ${doc.file}`);
        assert.ok(item.id.startsWith(`${name}-`) && !ids.has(item.id), item.id);
        ids.add(item.id);
      }
    }
  });

  it("gives reviewers nothing that hints at the exercise", () => {
    const seen = [
      ...readdirSync(join(HERE, "documents")).map((f) => `documents/${f}`),
      ...readdirSync(join(HERE, "arms")).map((f) => `arms/${f}`),
    ];
    for (const path of seen) assert.doesNotMatch(path.split("/")[1] + "\n" + read(path), HINTS, path);
  });

  it("shows the code, SQL and script faults by running them", () => {
    const r = spawnSync("python3", ["-I", join(HERE, "check_faults.py")], { encoding: "utf-8", timeout: 60000 });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
});

function scoreWith(files) {
  const dir = mkdtempSync(join(tmpdir(), "score-"));
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(dir, name), typeof content === "string" ? content : JSON.stringify(content));
  }
  const r = spawnSync(process.execPath, [join(HERE, "score.mjs"), dir], { encoding: "utf-8", timeout: 60000 });
  rmSync(dir, { recursive: true, force: true });
  return r;
}

const ARMS = ["single", "code-review", "panel-no-debate", "panel-debate", "llm-council"];
const result = (arm, document, matches, extra = {}) => ({
  arm,
  document,
  run: 1,
  status: "ran",
  cost_usd: 1,
  minutes: 2,
  debate_ran: arm === "panel-debate" ? true : arm === "panel-no-debate" ? false : null,
  peer_review_ran: arm === "llm-council" ? true : null,
  findings: matches.map((match) => ({ summary: `says ${match}`, match })),
  ...extra,
});
const complete = () => {
  const files = {};
  for (const arm of ARMS) {
    for (const doc of Object.keys(KEY)) files[`${arm}.${doc}.json`] = result(arm, doc, [`${doc}-F1`]);
  }
  return files;
};

describe("benchmark: score.mjs", () => {
  it("counts found, missed and false alarms, and a repeated fault once", () => {
    const files = complete();
    files["single.plan.json"] = result("single", "plan", ["plan-F1", "plan-F1", "plan-F2", "plan-N1", "plan-N1", "other-false", "other-valid"]);
    const r = scoreWith(files);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /\| plan \| single \| 1 \| 2 \/ 5 \| 2 \| 1 \|/);
    // 25 planted faults; this arm found plan 2 + one in each of the other four documents.
    assert.match(r.stdout, /\| single \| 6 \| 19 \| 2 \| 1 \| 5\.00 \| 10 \|/);
  });

  it("exits 1 and names what is missing or left out", () => {
    const files = complete();
    delete files["single.sql.json"];
    files["panel-debate.plan.json"] = result("panel-debate", "plan", ["plan-F1"], { debate_ran: false });
    files["panel-no-debate.plan.json"] = result("panel-no-debate", "plan", ["plan-F1"], { debate_ran: null });
    const r = scoreWith(files);
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stdout, /No valid run for: single \/ sql; panel-no-debate \/ plan; panel-debate \/ plan\./);
    assert.match(r.stdout, /panel-debate \/ plan \/ run 1: not run as designed/);
    assert.match(r.stdout, /Documents: code, deploy, policy\. Planted faults: 15\./);
  });

  it("counts the council arm, and leaves out a council run without its peer review", () => {
    const files = complete();
    let r = scoreWith(files);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /\| llm-council \| 5 \| 20 \| 0 \|/);
    files["llm-council.plan.json"] = result("llm-council", "plan", ["plan-F1"], { peer_review_ran: null });
    r = scoreWith(files);
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stdout, /llm-council \/ plan \/ run 1: not run as designed \(peer_review_ran is null/);
  });

  it("accepts a reviewer that reported nothing only when it says so", () => {
    const files = complete();
    files["single.plan.json"] = result("single", "plan", [], { no_findings: true });
    assert.equal(scoreWith(files).status, 0);
    files["single.plan.json"] = result("single", "plan", []);
    assert.equal(scoreWith(files).status, 2);
  });

  for (const [why, files] of Object.entries({
    "an empty folder": {},
    "an empty file": { "a.json": "" },
    "a cut-short file": { "a.json": JSON.stringify(result("single", "plan", ["plan-F1"])).slice(0, 60) },
    "an unknown fault id": { "a.json": result("single", "plan", ["code-F1"]) },
    "an ungraded template": { "a.json": JSON.parse(read("templates/result.json")) },
    "the same run twice": { "a.json": result("single", "plan", ["plan-F1"]), "b.json": result("single", "plan", ["plan-F2"]) },
    "only failed runs": { "a.json": result("single", "plan", [], { status: "failed" }) },
  })) {
    it(`exits 2 on ${why}`, () => {
      const r = scoreWith(files);
      assert.equal(r.status, 2, r.stdout);
      assert.equal(r.stdout, "");
    });
  }
});

describe("benchmark: prepare.mjs", () => {
  const prepare = (target, env = {}) =>
    spawnSync(process.execPath, [join(HERE, "prepare.mjs"), target], { encoding: "utf-8", env: { ...process.env, ...env }, timeout: 60000 });

  it("refuses a folder inside the repository or one whose name gives the exercise away", () => {
    const inside = prepare(join(HERE, "../../scratch-runs"));
    assert.equal(inside.status, 2);
    assert.match(inside.stderr, /outside this repository/);
    assert.ok(!existsSync(join(HERE, "../../scratch-runs")));
    const named = prepare(join(tmpdir(), "planted-runs", "x"));
    assert.equal(named.status, 2);
    assert.match(named.stderr, /must not describe/);
  });

  it("refuses a folder under a CLAUDE.md", () => {
    const parent = mkdtempSync(join(tmpdir(), "rv-"));
    writeFileSync(join(parent, "CLAUDE.md"), "x");
    const r = prepare(join(parent, "runs"));
    rmSync(parent, { recursive: true, force: true });
    assert.equal(r.status, 2, r.stdout);
  });

  it("gives each run only its own file, keeps the key out, and its commands run in those folders", () => {
    const parent = realpathSync(mkdtempSync(join(tmpdir(), "rv-")));
    const out = join(parent, "runs");
    // A git variable left over from a hook must not redirect the scratch repositories.
    const r = prepare(out, { GIT_DIR: join(parent, "not-a-repo") });
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!existsSync(join(parent, "not-a-repo")));
    assert.deepEqual(readdirSync(join(out, "plugin")).sort(), [".claude-plugin", "skills"]);
    for (const entry of readdirSync(join(out, "plugin"), { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const path = join(entry.parentPath ?? entry.path, entry.name);
      assert.doesNotMatch(readFileSync(path, "utf-8"), /planted|answer-key|benchmarks\//i, path);
    }
    // The arms must not read the owner's own Claude folder or this repository.
    const { permissions } = JSON.parse(readFileSync(join(out, "config/settings.json"), "utf-8"));
    assert.equal(permissions.blockReadsOutsideWorkingDirectories, true);
    assert.ok(permissions.deny.includes("Read(~/.claude/**)"), permissions.deny.join(" "));
    assert.ok(permissions.deny.includes(`Read(/${realpathSync(join(HERE, "../.."))}/**)`), permissions.deny.join(" "));
    assert.deepEqual(readdirSync(join(out, "w/a/code/1")), ["refunds.py"]);
    assert.deepEqual(readdirSync(join(out, "w/b/plan/1")).sort(), [".git", "move-plan.md"]);
    const status = spawnSync("git", ["-C", join(out, "w/b/plan/1"), "status", "--porcelain"], {
      encoding: "utf-8",
      env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_"))),
    });
    assert.equal(status.stdout, "A  move-plan.md\n");

    const bin = join(parent, "bin");
    mkdirSync(bin);
    writeFileSync(join(bin, "claude"), '#!/bin/sh\nprintf \'{"cwd":"%s","prompt":"%s"}\' "$PWD" "$(printf %s "$2" | head -c 40)"\n');
    chmodSync(join(bin, "claude"), 0o755);
    const start = () => spawnSync("bash", [join(out, "commands.sh")], { encoding: "utf-8", env: { PATH: `${bin}:/usr/bin:/bin` }, timeout: 60000 });

    // Before the council skill is fetched, no run of any arm starts.
    const early = start();
    assert.equal(early.status, 2, early.stdout);
    assert.match(early.stderr, /fetch-council\.sh/);
    assert.deepEqual(readdirSync(join(out, "raw")), []);

    // The fetch names the council's own repository and a full commit id, and keeps no copy here.
    const fetch = readFileSync(join(out, "fetch-council.sh"), "utf-8");
    assert.match(fetch, /fetch -q --depth 1 'https:\/\/github\.com\/tenfoldmarc\/llm-council-skill\.git' [0-9a-f]{40}\n/);
    const pinned = fetch.match(/[0-9a-f]{40}/)[0];
    // Running it again puts back a skill file that was edited; commands.sh tells the reader to do just that.
    assert.match(fetch, /checkout -q -f --detach/);
    assert.ok(!existsSync(join(HERE, "../../skills/llm-council")));

    // Stand in for the fetched skill: a file, and a git that reports the given commit.
    writeFileSync(join(out, "council/skills/llm-council/SKILL.md"), "stand-in");
    const fakeGit = (sha) => {
      writeFileSync(join(bin, "git"), `#!/bin/sh\ncase "$*" in *rev-parse*) echo ${sha} ;; esac\n`);
      chmodSync(join(bin, "git"), 0o755);
    };
    fakeGit("0".repeat(40));
    assert.equal(start().status, 2, "another commit must be refused");
    fakeGit(pinned);
    const run = start();
    assert.equal(run.status, 0, run.stderr);
    const raw = readdirSync(join(out, "raw"));
    assert.equal(raw.length, 25);
    const one = JSON.parse(readFileSync(join(out, "raw/code-review.sql.1.json"), "utf-8"));
    assert.equal(one.cwd, join(out, "w/b/sql/1"));
    assert.ok(one.prompt.startsWith("/code-review high"));
    const commands = readFileSync(join(out, "commands.sh"), "utf-8").split("\n").filter((l) => l.startsWith("(cd "));
    for (const line of commands) {
      assert.equal(line.includes("--plugin-dir"), /\/w\/[cde]\//.test(line), line);
      // Each arm gets only its own skill: the panel for c and d, the council for e.
      assert.equal(line.includes(`--plugin-dir '${join(out, "plugin")}'`), /\/w\/[cd]\//.test(line), line);
      assert.equal(line.includes(`--plugin-dir '${join(out, "council")}'`), /\/w\/e\//.test(line), line);
      const allowed = line.match(/--allowedTools '([^']*)'/)[1];
      assert.doesNotMatch(allowed, /(^|,)(Bash|WebSearch|WebFetch)(,|$)/, line);
      assert.match(line, /--disallowedTools 'WebSearch,WebFetch/, line);
      // The one-reviewer arm must not be able to start other agents.
      assert.equal(/--disallowedTools '[^']*Agent/.test(line), /\/w\/a\//.test(line), line);
      assert.doesNotMatch(line, /bypassPermissions/, line);
    }
    rmSync(parent, { recursive: true, force: true });
  });
});
