#!/usr/bin/env node
/**
 * Builds a throwaway workspace for the four arms, outside this repository.
 *
 *   node prepare.mjs <new-folder> [--runs N]
 *
 * <new-folder>/plugin        the plugin, holding only .claude-plugin/ and skills/
 * <new-folder>/config        an empty CLAUDE_CONFIG_DIR (log in once before running)
 * <new-folder>/w/<arm>/<doc>/<run>/   one file under review each (arm b also has a git history)
 * <new-folder>/raw           where commands.sh writes each run's JSON output
 * <new-folder>/commands.sh   one command per run
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = realpathSync(resolve(HERE, "../.."));
export const ARMS = {
  single: { folder: "a", prompt: "a-single-reviewer.txt" },
  "code-review": { folder: "b", prompt: "b-code-review.txt" },
  "panel-no-debate": { folder: "c", prompt: "c-panel-no-debate.txt" },
  "panel-debate": { folder: "d", prompt: "d-panel-debate.txt" },
};
const GIT_READS = "Bash(git diff:*),Bash(git log:*),Bash(git status:*),Bash(git show:*)";
const TOOLS = {
  single: "Read,Glob,Grep",
  "code-review": `Read,Glob,Grep,Skill,Agent,${GIT_READS}`,
  "panel-no-debate": `Read,Glob,Grep,Skill,Agent,Write,Edit,${GIT_READS}`,
  "panel-debate": `Read,Glob,Grep,Skill,Agent,Write,Edit,${GIT_READS}`,
};

/** No arm gets the web. The one-reviewer arm also cannot start other agents. */
const DENIED = { single: "WebSearch,WebFetch,Agent,Task" };

function fail(message) {
  console.error(`prepare: ${message}`);
  process.exit(2);
}

const quote = (s) => `'${s.replaceAll("'", `'\\''`)}'`;

/** The path a not-yet-created folder will really have, with links in its parents resolved. */
function realTarget(target) {
  let existing = resolve(target);
  const rest = [];
  while (!existsSync(existing)) {
    rest.unshift(existing.split(sep).pop());
    existing = dirname(existing);
  }
  return join(realpathSync(existing), ...rest);
}

function checkTarget(out) {
  if (out === REPO || out.startsWith(REPO + sep)) fail("the folder must be outside this repository");
  if (/(^|[^a-z])(plant(ed)?|faults?|bench(mark)?|seeded|answers?)([^a-z]|$)/i.test(out)) fail(`the folder path must not describe the exercise: ${out}`);
  if (existsSync(out) && readdirSync(out).length) fail(`${out} is not empty`);
  for (let dir = dirname(out); ; dir = dirname(dir)) {
    for (const name of ["CLAUDE.md", "CLAUDE.local.md", "AGENTS.md", ".claude/CLAUDE.md"]) {
      if (existsSync(join(dir, name))) fail(`${join(dir, name)} would be loaded into every run; pick a folder elsewhere, such as under /tmp`);
    }
    if (dir === dirname(dir)) break;
  }
}

function git(cwd, ...args) {
  // Run from a git hook, GIT_DIR and friends would point these commands at the caller's repository.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
  execFileSync("git", ["-c", "user.name=reviewer", "-c", "user.email=reviewer@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd, env, stdio: "pipe" });
}

function main(argv) {
  const target = argv[0];
  if (!target || target.startsWith("--")) fail("usage: node prepare.mjs <new-folder> [--runs N]");
  const at = argv.indexOf("--runs");
  const runs = at === -1 ? 1 : Number(argv[at + 1]);
  if (!Number.isInteger(runs) || runs < 1) fail("--runs needs a whole number of 1 or more");
  const out = realTarget(target);
  checkTarget(out);

  const documents = JSON.parse(readFileSync(join(HERE, "key", "answer-key.json"), "utf-8")).documents;
  for (const part of [".claude-plugin", "skills"]) cpSync(join(REPO, part), join(out, "plugin", part), { recursive: true });
  for (const dir of ["config", "raw", "prompts"]) mkdirSync(join(out, dir), { recursive: true });
  // File tools stay inside each run's folder. The deny rules name the two places that matter most.
  const deny = ["Read(~/.claude/**)", `Read(/${REPO}/**)`];
  if (process.env.CLAUDE_CONFIG_DIR) deny.push(`Read(/${resolve(process.env.CLAUDE_CONFIG_DIR)}/**)`);
  writeFileSync(join(out, "config", "settings.json"), JSON.stringify({ permissions: { blockReadsOutsideWorkingDirectories: true, deny } }, null, 2) + "\n");

  const commands = [
    "#!/usr/bin/env bash",
    "# One fresh session per line. Log in once first:  CLAUDE_CONFIG_DIR=" + quote(join(out, "config")) + " claude   then /login",
    "set -u",
    ': "${MODEL:=opus}"',
    "",
  ];
  for (let run = 1; run <= runs; run++) {
    for (const [arm, { folder, prompt }] of Object.entries(ARMS)) {
      for (const [doc, { file }] of Object.entries(documents)) {
        const dir = join(out, "w", folder, doc, String(run));
        mkdirSync(dir, { recursive: true });
        if (arm === "code-review") {
          git(dir, "init", "-q", "-b", "main");
          git(dir, "commit", "-q", "--allow-empty", "-m", "start");
          git(dir, "checkout", "-q", "-b", "change");
        }
        copyFileSync(join(HERE, "documents", file), join(dir, file));
        if (arm === "code-review") git(dir, "add", "--", file);
        const promptFile = join(out, "prompts", `${folder}-${doc}.txt`);
        writeFileSync(promptFile, readFileSync(join(HERE, "arms", prompt), "utf-8").trim().replaceAll("{FILE}", file) + "\n");
        // --add-dir lets the panel read its own reference files despite the read block.
        const plugin = arm.startsWith("panel") ? ` --add-dir ${quote(join(out, "plugin"))} --plugin-dir ${quote(join(out, "plugin"))}` : "";
        commands.push(
          `(cd ${quote(dir)} && CLAUDE_CONFIG_DIR=${quote(join(out, "config"))} claude -p "$(cat ${quote(promptFile)})"` +
            ` --model "$MODEL" --effort high --permission-mode acceptEdits --allowedTools ${quote(TOOLS[arm])} --disallowedTools ${quote(DENIED[arm] ?? "WebSearch,WebFetch")}${plugin}` +
            ` --output-format json < /dev/null > ${quote(join(out, "raw", `${arm}.${doc}.${run}.json`))})`
        );
      }
    }
  }
  writeFileSync(join(out, "commands.sh"), commands.join("\n") + "\n", { mode: 0o755 });
  console.log(`${Object.keys(ARMS).length * Object.keys(documents).length * runs} runs prepared in ${out}`);
  console.log(`Read ${join(out, "commands.sh")}, log in once, then run it.`);
}

main(process.argv.slice(2));
