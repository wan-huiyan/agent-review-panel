/**
 * Existence-review workflow tests.
 *
 * Runs skills/skill-portfolio-existence-review/scripts/existence_review_workflow.js
 * with stand-ins for the Workflow globals (agent, parallel, phase, log), so no
 * model is called. Checks the agent ceiling, the fallback when the specialist
 * agent type is not installed, the refusal to run on empty input, and that a
 * weakened run says so.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = readFileSync(
  resolve(ROOT, "skills/skill-portfolio-existence-review/scripts/existence_review_workflow.js"),
  "utf-8"
);
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const MAX_AGENTS = 9;
const GOOD = { contextBrief: "two invented projects", artifacts: ["alpha", "beta"] };

// installed: agent types the stand-in knows. dies: labels that return nothing.
async function run(args, { installed = [], dies = [], factcheck } = {}) {
  const calls = [];
  const agent = async (prompt, opts = {}) => {
    calls.push(opts.label);
    if (opts.agentType && opts.agentType !== "general-purpose" && !installed.includes(opts.agentType)) {
      throw new Error(`unknown agent type ${opts.agentType}`);
    }
    if (dies.includes(opts.label)) return null;
    if (opts.label.startsWith("review:")) {
      return {
        persona: opts.label.slice(7),
        verdicts: [],
        highest_value_take: "",
        cross_cutting: "",
        external_claims: [],
      };
    }
    if (opts.label === "competitive-factcheck") {
      return factcheck ?? { web_access: true, claims_checked: [{ claim: "c", verdict: "CONFIRMED", evidence: "url" }], differentiation_verdict: "" };
    }
    return { ok: true };
  };
  const parallel = (thunks) => Promise.all(thunks.map((t) => t().catch(() => null)));
  const body = SOURCE.replace(/^export const meta/m, "const meta");
  const fn = new AsyncFunction("args", "agent", "parallel", "phase", "log", body);
  const out = await fn(args, agent, parallel, () => {}, () => {});
  return { out, calls };
}

describe("existence-review workflow", () => {
  it(`launches at most ${MAX_AGENTS} agents when the specialist type is installed`, async () => {
    const { calls } = await run(GOOD, { installed: ["voltagent-research:competitive-analyst"] });
    assert.ok(calls.length <= MAX_AGENTS, `${calls.length} agents: ${calls.join(", ")}`);
  });

  it(`keeps the competitive analyst and stays within ${MAX_AGENTS} without the specialist type`, async () => {
    const { out, calls } = await run(GOOD);
    assert.ok(calls.length <= MAX_AGENTS, `${calls.length} launches: ${calls.join(", ")}`);
    assert.equal(out.reviews.length, 5);
    assert.ok(out.reviews.some((r) => r.persona === "competitive-analyst"));
    assert.deepEqual(out.weakened, []);
  });

  it("refuses to run without a brief or without projects, launching nothing", async () => {
    for (const args of [undefined, {}, { contextBrief: "  ", artifacts: ["a"] }, { contextBrief: "x", artifacts: [] }]) {
      let launched = 0;
      const fn = new AsyncFunction("args", "agent", "parallel", "phase", "log", SOURCE.replace(/^export const meta/m, "const meta"));
      await assert.rejects(
        fn(args, async () => { launched++; return {}; }, async (t) => Promise.all(t.map((x) => x())), () => {}, () => {}),
        /contextBrief|artifacts/
      );
      assert.equal(launched, 0);
    }
  });

  it("names a reviewer that returned nothing", async () => {
    const { out } = await run(GOOD, { dies: ["review:devils-advocate"] });
    assert.match(out.weakened.join(" "), /devils-advocate/);
  });

  it("says so when the web check did not happen", async () => {
    for (const opts of [
      { dies: ["competitive-factcheck"] },
      { factcheck: { web_access: false, claims_checked: [], differentiation_verdict: "" } },
      { factcheck: { web_access: true, claims_checked: [], differentiation_verdict: "" } },
      { factcheck: { web_access: true, claims_checked: [{ claim: "c", verdict: "INCONCLUSIVE", evidence: "" }], differentiation_verdict: "" } },
    ]) {
      const { out } = await run(GOOD, opts);
      assert.match(out.weakened.join(" "), /web check/i);
    }
  });

  it("fails instead of judging when no reviewer returned anything", async () => {
    const dies = ["product-strategist", "portfolio-architect", "sustainability-risk", "devils-advocate", "competitive-analyst"].map((s) => `review:${s}`);
    await assert.rejects(run(GOOD, { dies }), /no reviewer/i);
  });
});

describe("existence review: placement", () => {
  const dir = resolve(ROOT, "skills/skill-portfolio-existence-review");
  const skill = readFileSync(resolve(dir, "SKILL.md"), "utf-8");
  const description = skill.split("\n---")[0].replace(/\n\s+/g, " ");

  it("names the placement questions in its description", () => {
    for (const phrase of [
      "which of my skills should go in repo X",
      "scan my skills and tell me what to add or update in these repos",
      "where should this new skill live",
      "find skills in the wrong bundle or duplicated across repos",
      "which repos have stale copies of skills I've improved locally",
    ]) {
      assert.ok(description.includes(phrase), phrase);
    }
    assert.doesNotMatch(description, /choosing which repo/);
  });

  it("keeps the steps in a reference file that is read only for placement", () => {
    assert.match(skill, /\[`references\/placement\.md`\]\(references\/placement\.md\) only when placement is asked/);
    const steps = readFileSync(resolve(dir, "references/placement.md"), "utf-8");
    for (const heading of ["Stage 1", "Stage 2", "Stage 3", "Stage 4", "ADD:", "UPDATE:", "CROSS-LINK:"]) {
      assert.ok(steps.includes(heading), heading);
    }
    assert.match(steps, /at most 8 scan/);
    assert.ok(existsSync(resolve(dir, "references/placement-scan-brief.md")));
  });
});
