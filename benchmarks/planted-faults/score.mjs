#!/usr/bin/env node
/**
 * Counts found, missed and false alarms from graded runs.
 *
 *   node score.mjs <folder-of-graded-json> [--key key/answer-key.json]
 *
 * One JSON file per run; see templates/result.json and GRADING.md.
 *
 * Exit 0: every arm has a valid run for every document.
 * Exit 1: scored, but some runs are missing or were left out; the table says which.
 * Exit 2: could not score (no files, unreadable or cut-short file, unknown id).
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ARMS = ["single", "code-review", "panel-no-debate", "panel-debate", "llm-council"];
/** Arms that must show they ran as designed: the result field that says so, and the value it needs. */
const AS_DESIGNED = {
  "panel-no-debate": ["debate_ran", false],
  "panel-debate": ["debate_ran", true],
  "llm-council": ["peer_review_ran", true],
};
/** Documents the built-in code review is not designed for. */
const OUTSIDE_CODE_REVIEW = ["plan", "policy"];

class CannotScore extends Error {}

function readJSON(path) {
  try {
    return JSON.parse(readFileSync(path, "utf-8"));
  } catch (error) {
    throw new CannotScore(`${path}: ${error.message}`);
  }
}

function checkResult(result, file, documents) {
  const bad = (why) => {
    throw new CannotScore(`${file}: ${why}`);
  };
  if (!result || typeof result !== "object") bad("not a JSON object");
  if (!ARMS.includes(result.arm)) bad(`arm must be one of ${ARMS.join(", ")}`);
  if (!Object.hasOwn(documents, result.document)) bad(`document must be one of ${Object.keys(documents).join(", ")}`);
  if (!Number.isInteger(result.run) || result.run < 1) bad("run must be a whole number of 1 or more");
  if (!["ran", "failed"].includes(result.status)) bad('status must be "ran" or "failed"');
  if (result.status === "failed") return;
  if (!Array.isArray(result.findings)) bad("findings must be a list");
  if (!result.findings.length && result.no_findings !== true) {
    bad('findings is empty: set "no_findings": true if the reviewer really reported nothing');
  }
  if (result.findings.length && result.no_findings === true) bad("no_findings is true but findings is not empty");
  const doc = documents[result.document];
  const known = new Set([...doc.faults, ...doc.non_faults].map((x) => x.id).concat("other-valid", "other-false"));
  for (const finding of result.findings) {
    if (!finding || typeof finding.summary !== "string" || !finding.summary.trim()) bad("every finding needs a summary");
    if (!known.has(finding.match)) bad(`unknown or ungraded match "${finding.match}"`);
  }
}

export function score(results, documents) {
  const cells = new Map();
  const left = [];
  const seen = new Set();
  for (const { file, result } of results) {
    checkResult(result, file, documents);
    const id = `${result.arm} / ${result.document} / run ${result.run}`;
    if (seen.has(id)) throw new CannotScore(`${file}: a second result for ${id}`);
    seen.add(id);
    if (result.status === "failed") {
      left.push(`${id}: the run failed`);
      continue;
    }
    const [field, needed] = AS_DESIGNED[result.arm] ?? [];
    if (field && result[field] !== needed) {
      left.push(`${id}: not run as designed (${field} is ${JSON.stringify(result[field])}, this arm needs ${needed})`);
      continue;
    }
    const doc = documents[result.document];
    const hit = new Set(result.findings.map((f) => f.match));
    const found = doc.faults.filter((x) => hit.has(x.id)).length;
    const run = {
      found,
      missed: doc.faults.length - found,
      falseAlarms: doc.non_faults.filter((x) => hit.has(x.id)).length + result.findings.filter((f) => f.match === "other-false").length,
      otherValid: result.findings.filter((f) => f.match === "other-valid").length,
      cost: typeof result.cost_usd === "number" ? result.cost_usd : null,
      minutes: typeof result.minutes === "number" ? result.minutes : null,
    };
    const key = `${result.arm}|${result.document}`;
    cells.set(key, [...(cells.get(key) ?? []), run]);
  }
  const missing = [];
  for (const arm of ARMS) for (const doc of Object.keys(documents)) if (!cells.has(`${arm}|${doc}`)) missing.push(`${arm} / ${doc}`);
  return { cells, left, missing };
}

const FIELDS = ["found", "missed", "falseAlarms", "otherValid", "cost", "minutes"];

function mean(runs) {
  const out = { runs: runs.length };
  for (const f of FIELDS) out[f] = runs.some((r) => r[f] === null) ? null : runs.reduce((a, r) => a + r[f], 0) / runs.length;
  return out;
}

const show = (v, digits = 1) => (v === null ? "not recorded" : digits === 2 ? v.toFixed(2) : Number.isInteger(v) ? String(v) : v.toFixed(digits));

function totals(title, docs, { cells }, documents) {
  const lines = [`## ${title}`, ""];
  if (!docs.length) return [...lines, "No document has a valid run from all five arms.", ""];
  const planted = docs.reduce((a, d) => a + documents[d].faults.length, 0);
  lines.push(`Documents: ${docs.join(", ")}. Planted faults: ${planted}. Each figure is the mean per run, summed over documents.`, "");
  lines.push("| Arm | Found | Missed | False alarms | Other real | Cost (USD) | Minutes |", "|---|---|---|---|---|---|---|");
  for (const arm of ARMS) {
    const means = docs.map((d) => mean(cells.get(`${arm}|${d}`)));
    const sum = (f) => (means.some((m) => m[f] === null) ? null : means.reduce((a, m) => a + m[f], 0));
    const note = arm === "code-review" && docs.some((d) => OUTSIDE_CODE_REVIEW.includes(d)) ? " (outside its design on plan, policy)" : "";
    lines.push(`| ${arm}${note} | ${show(sum("found"))} | ${show(sum("missed"))} | ${show(sum("falseAlarms"))} | ${show(sum("otherValid"))} | ${show(sum("cost"), 2)} | ${show(sum("minutes"))} |`);
  }
  return [...lines, ""];
}

export function report(scored, documents) {
  const { cells, left, missing } = scored;
  const common = Object.keys(documents).filter((d) => ARMS.every((a) => cells.has(`${a}|${d}`)));
  const lines = ["# Scores", ""];
  lines.push(...totals("All documents every arm completed", common, scored, documents));
  lines.push(...totals("Code, SQL and script only (all inside /code-review's design)", common.filter((d) => !OUTSIDE_CODE_REVIEW.includes(d)), scored, documents));
  lines.push("## Per document", "", "| Document | Arm | Runs | Found / planted | False alarms | Other real |", "|---|---|---|---|---|---|");
  for (const [d, doc] of Object.entries(documents)) {
    for (const arm of ARMS) {
      const runs = cells.get(`${arm}|${d}`);
      if (!runs) {
        lines.push(`| ${d} | ${arm} | 0 | not run | | |`);
        continue;
      }
      const m = mean(runs);
      lines.push(`| ${d} | ${arm} | ${m.runs} | ${show(m.found)} / ${doc.faults.length} | ${show(m.falseAlarms)} | ${show(m.otherValid)} |`);
    }
  }
  if (left.length) lines.push("", "## Left out", "", ...left.map((x) => `- ${x}`));
  if (missing.length) lines.push("", "## Missing", "", `No valid run for: ${missing.join("; ")}.`);
  return lines.join("\n") + "\n";
}

function main(argv) {
  const folder = argv[0];
  if (!folder || folder.startsWith("--")) throw new CannotScore("usage: node score.mjs <folder-of-graded-json> [--key file]");
  const at = argv.indexOf("--key");
  const documents = readJSON(at === -1 ? join(HERE, "key", "answer-key.json") : argv[at + 1]).documents;
  if (!documents || !Object.keys(documents).length) throw new CannotScore("the key lists no documents");
  let names;
  try {
    names = readdirSync(folder).filter((n) => n.endsWith(".json")).sort();
  } catch (error) {
    throw new CannotScore(error.message);
  }
  if (!names.length) throw new CannotScore(`no .json files in ${folder}`);
  const scored = score(names.map((n) => ({ file: n, result: readJSON(join(folder, n)) })), documents);
  if (!scored.cells.size) throw new CannotScore(`no run could be scored:\n${scored.left.join("\n")}`);
  process.stdout.write(report(scored, documents));
  return scored.left.length || scored.missing.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    if (!(error instanceof CannotScore)) console.error(error.stack);
    else console.error(`could not score: ${error.message}`);
    process.exitCode = 2;
  }
}
