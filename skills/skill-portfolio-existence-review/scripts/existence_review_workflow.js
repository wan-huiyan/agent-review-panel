// Reusable Workflow template for skill-portfolio-existence-review.
// Run via the Workflow tool. Pass `args` = { contextBrief: string, artifacts: string[] }
//   - contextBrief: the Phase-1 fact-grounded brief (artifact descriptions, classifications,
//     PUBLISHED-vs-local reconciliation, pre-grounded competitor facts, public/private status,
//     asymmetric-emphasis note). THIS IS LOAD-BEARING — build it before launching (see SKILL.md Phase 1).
//   - artifacts: the artifact names/slugs under review (used to size the verdict schema).
// The orchestrator writes the returned object to existence_review_report.md (+ optional HTML)
// and preserves the raw panel output under state/. See references/method.md for the report template.
//
// This template encodes the disciplines D1–D7. Do NOT delete the fact-check phase or the
// external_claims basis-tagging — they are what make an existence verdict trustworthy.

export const meta = {
  name: 'skill-portfolio-existence-review',
  description: 'Existence/strategy audit: should each published artifact exist at all? Per-artifact KEEP/CONSOLIDATE/KILL/PIVOT.',
  phases: [
    { title: 'Review', detail: 'existence-pinned reviewers in parallel' },
    { title: 'Debate', detail: 'cross-examination + groupthink check' },
    { title: 'Audit+Verify', detail: 'completeness audit + web fact-check of differentiation' },
    { title: 'Judge', detail: 'forced per-artifact verdict table' },
  ],
}

const CONTEXT = (args && args.contextBrief) || '(no contextBrief passed — STOP and build the Phase-1 grounded brief first; see SKILL.md)'
const ARTIFACTS = (args && args.artifacts) || []
const N = Math.max(ARTIFACTS.length, 1)

const ENUM = ['KEEP', 'CONSOLIDATE', 'KILL', 'PIVOT']
const REVIEW_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['persona', 'verdicts', 'highest_value_take', 'cross_cutting', 'external_claims'],
  properties: {
    persona: { type: 'string' },
    verdicts: {
      type: 'array', minItems: N, maxItems: N,
      items: {
        type: 'object', additionalProperties: false,
        required: ['artifact', 'verdict', 'confidence', 'rationale', 'steelman_against_self'],
        properties: {
          artifact: { type: 'string' },
          verdict: { type: 'string', enum: ENUM },
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          rationale: { type: 'string', description: 'pinned to EXISTENCE axis (not quality), <=120 words' },
          steelman_against_self: { type: 'string', description: 'strongest argument AGAINST my own verdict, <=50 words' },
        },
      },
    },
    highest_value_take: { type: 'string', description: 'deep differentiation/keep-building take on the un-sunk / highest-emphasis artifact' },
    cross_cutting: { type: 'string', description: 'one portfolio-level observation' },
    external_claims: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['claim', 'basis'],
        properties: {
          claim: { type: 'string' },
          basis: { type: 'string', enum: ['web-verified', 'read-repo-file', 'verified-from-brief', 'UNVERIFIED-from-memory'] },
        },
      },
    },
  },
}

const PERSONAS = [
  { slug: 'product-strategist', name: 'Product Strategist', intensity: '50%',
    lens: 'First-principles. Does each artifact serve a real, DISTINCT job-to-be-done, or is it portfolio sprawl driven by the joy of building? Who is the user (the author? the public? both)? For a solo maintainer publishing publicly, what is the actual utility/adoption case for each?' },
  { slug: 'portfolio-architect', name: 'Portfolio / Architecture Critic', intensity: '50%',
    lens: 'Backward from "what would a clean portfolio look like". Redundancy (same thing in two places), coupling (A hard-depends on B in another repo), and the RIGHT UNIT OF DISTRIBUTION (standalone repo vs bundle plugin vs sub-track). Is a bundle one coherent thing or two stapled together?' },
  { slug: 'sustainability-risk', name: 'Sustainability / Maintenance Risk Assessor', intensity: '30%',
    lens: 'Failure-mode simulation. Quantify the ongoing COST of existence for ONE human: each standalone repo = its own CI/releases/version-bump/issues; each sync action = a drift surface; a web app = a whole dep/build chain vs a markdown skill. What rots first when the maintainer gets busy? An artifact that will silently rot is a liability.' },
  { slug: 'devils-advocate', name: "Devil's Advocate (Delete-It-All)", intensity: '20%',
    lens: 'MANDATE: argue the strongest case to KILL or CONSOLIDATE every artifact. Default to KILL; make each KEEP be earned. For each: what is the laziest alternative that makes it unnecessary (an existing tool, a one-liner, a manual habit, a single combined repo)? Name the sunk-cost fallacy where you see it. You are the antidote to "everything is fine".' },
]

// ---- Phase: Review (5 parallel; Competitive Analyst is web-enabled) ----
phase('Review')
const thunks = PERSONAS.map((p) => () =>
  agent(
    `You are the ${p.name} on an adversarial EXISTENCE-review panel (agreement intensity ${p.intensity}).\n\nYOUR LENS: ${p.lens}\n\n${CONTEXT}\n\nRULES:\n- Give a KEEP/CONSOLIDATE/KILL/PIVOT verdict for ALL artifacts, each pinned to the EXISTENCE axis (redundancy/differentiation/maintenance/coherence/earns-its-keep) — NOT quality (README polish, code, versions).\n- Tag every claim about an EXTERNAL tool or LIVE state in external_claims with its basis; if you only "know" it from training data, mark it UNVERIFIED-from-memory — do not state it as fact.\n- Honour the brief's asymmetric emphasis: sharpest thinking on the un-sunk / in-progress artifact and the cleanest redundancies; for daily-used artifacts, rule on COUPLING not existence.\n- For each verdict include the strongest argument AGAINST your own position.`,
    { label: `review:${p.slug}`, phase: 'Review', schema: REVIEW_SCHEMA },
  ),
)
thunks.push(() =>
  agent(
    `You are the Competitive Analyst on an adversarial EXISTENCE-review panel. Rule on DIFFERENTIATION / MOAT: does each artifact exist in a space where it has a defensible reason to exist, or is it a reinvention of something better that already exists?\n\n${CONTEXT}\n\nYOU MUST WEB-VERIFY, NOT ASSUME. Use WebSearch/WebFetch to check the real CURRENT feature sets of any competitor/external tools that might make an artifact redundant. A differentiation verdict resting on unverified memory is worthless — that is the exact failure this role prevents. Tag every external claim's basis. Concentrate your sharpest analysis on the un-sunk / highest-emphasis artifact. Give KEEP/CONSOLIDATE/KILL/PIVOT for all, with the evidence behind each differentiation call in highest_value_take.`,
    { label: 'review:competitive-analyst', phase: 'Review', schema: REVIEW_SCHEMA, agentType: 'voltagent-research:competitive-analyst' },
  ),
)
const reviews = (await parallel(thunks)).filter(Boolean)

const matrix = reviews.map((r) => ({
  persona: r.persona,
  verdicts: r.verdicts.map((v) => `${v.artifact}:${v.verdict}(${v.confidence})`).join(' | '),
  highest_value_take: r.highest_value_take,
  cross: r.cross_cutting,
}))
const unverified = reviews.flatMap((r) => (r.external_claims || []).filter((c) => c.basis === 'UNVERIFIED-from-memory').map((c) => `[${r.persona}] ${c.claim}`))
const digest = JSON.stringify({ matrix, unverified }, null, 1)
log(`Round 0: ${reviews.length} reviewers, ${unverified.length} unverified external claims flagged for fact-check.`)

// ---- Phase: Debate (1 round, groupthink check) ----
phase('Debate')
const DEBATE_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['persona', 'changed', 'held', 'groupthink_flag', 'sharpest_new_point'],
  properties: {
    persona: { type: 'string' },
    changed: { type: 'string', description: 'where another reviewer moved you (or "none")' },
    held: { type: 'string', description: 'where you hold, and the crux of the disagreement' },
    groupthink_flag: { type: 'string', description: 'any verdict the panel agreed on TOO easily / via shared bias / off the same lines without independent verification — especially easy KEEPs' },
    sharpest_new_point: { type: 'string', description: 'one point no reviewer made in round 0' },
  },
}
const debate = (await parallel(
  [...PERSONAS, { slug: 'competitive-analyst', name: 'Competitive Analyst' }].map((p) => () =>
    agent(
      `You are the ${p.name}, cross-examination round of the existence-review panel.\n\nRound-0 verdict matrix + each reviewer's highest-value take + the UNVERIFIED claims:\n${digest}\n\nEngage adversarially: where did someone change your mind? where do you HOLD and what is the precise crux? FLAG GROUPTHINK — did the panel converge too easily, via shared bias, or by all reading the same lines? (Sycophancy toward consensus is the known failure mode — scrutinise easy KEEPs hardest.) Add the single sharpest point nobody made. Stay pinned to EXISTENCE, not quality.`,
      { label: `debate:${p.slug}`, phase: 'Debate', schema: DEBATE_SCHEMA },
    ),
  ),
)).filter(Boolean)

// ---- Phase: Audit + Verify (completeness audit + web fact-check, parallel) ----
phase('Audit+Verify')
const AUDIT_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['missed_angles', 'overlooked_kill_or_consolidate_case', 'unexamined_risks'],
  properties: {
    missed_angles: { type: 'array', items: { type: 'string' } },
    overlooked_kill_or_consolidate_case: { type: 'string' },
    unexamined_risks: { type: 'array', items: { type: 'string' } },
  },
}
const FACTCHECK_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['claims_checked', 'differentiation_verdict'],
  properties: {
    claims_checked: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['claim', 'verdict', 'evidence'],
        properties: {
          claim: { type: 'string' },
          verdict: { type: 'string', enum: ['CONFIRMED', 'REFUTED', 'PARTIAL', 'INCONCLUSIVE'] },
          evidence: { type: 'string', description: 'with source URL where applicable' },
        },
      },
    },
    differentiation_verdict: { type: 'string', description: 'evidence-based: is each artifact differentiated enough to exist?' },
  },
}
const [audit, factcheck] = await parallel([
  () => agent(
    `You are the Completeness Auditor for the existence-review panel. You do NOT re-grade — find what the panel MISSED about whether these artifacts should exist.\n\n${CONTEXT}\n\nPanel matrix + debate:\n${digest}\n\nHunt for overlooked existence-relevant angles: discoverability/install friction; public-product-vs-private-tool framing; whether a standalone artifact should fold into an existing sibling that already does the work; whether a bundle's contents have outgrown its name; cross-repo citations that make a "redundant" repo actually load-bearing. Surface the strongest KILL/CONSOLIDATE case the panel under-weighted.`,
    { label: 'completeness-audit', phase: 'Audit+Verify', schema: AUDIT_SCHEMA },
  ),
  () => agent(
    `You are the Fact Verifier for the existence-review panel. Independently VERIFY the discriminating external claims these verdicts rest on, using WebSearch/WebFetch and reading the artifacts' local source where relevant.\n\nVerify especially: any incumbent/competitor whose existence would make an artifact redundant (check its CURRENT feature set at its repo/docs); any "this is unique" or "this is just X" claim; and re-check these claims reviewers asserted from memory:\n${unverified.length ? unverified.map((c, i) => `${i + 1}. ${c}`).join('\n') : '(none flagged)'}\n\nFor each: CONFIRMED / REFUTED / PARTIAL / INCONCLUSIVE with evidence + source URL. Then give an evidence-based differentiation_verdict per contested artifact.`,
    { label: 'competitive-factcheck', phase: 'Audit+Verify', schema: FACTCHECK_SCHEMA, agentType: 'general-purpose' },
  ),
])

// ---- Phase: Judge ----
phase('Judge')
const JUDGE_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['headline_verdict', 'existence_coherence_score', 'per_artifact', 'highest_value_decision', 'consolidation_plan', 'preserved_dissent', 'what_changed_after_factcheck'],
  properties: {
    headline_verdict: { type: 'string' },
    existence_coherence_score: { type: 'number' },
    per_artifact: {
      type: 'array', minItems: N, maxItems: N,
      items: {
        type: 'object', additionalProperties: false,
        required: ['artifact', 'verdict', 'confidence', 'one_line', 'reasoning', 'key_action', 'remediation'],
        properties: {
          artifact: { type: 'string' }, verdict: { type: 'string', enum: ENUM }, confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          one_line: { type: 'string' }, reasoning: { type: 'string' }, key_action: { type: 'string' },
          remediation: {
            type: 'object', additionalProperties: false,
            required: ['steps', 'executor', 'blast_radius', 'effort', 'verification'],
            properties: {
              steps: { type: 'array', items: { type: 'string' }, description: 'ordered concrete actions (commands/files), not "consolidate it"' },
              executor: { type: 'string', description: 'who runs it: skill-portfolio-audit | skill-sync | git/gh | manual | none (KEEP w/ no action)' },
              blast_radius: { type: 'string', description: 'what else it touches / could break (citations, installs, dependents, open PRs)' },
              effort: { type: 'string', enum: ['S', 'M', 'L', 'none'] },
              verification: { type: 'string', description: 'the single read-only check that proves the fix landed' },
            },
          },
        },
      },
    },
    highest_value_decision: { type: 'string', description: 'detailed keep/pivot/kill call on the un-sunk artifact + the minimum bar that would justify it' },
    consolidation_plan: { type: 'array', items: { type: 'string' } },
    preserved_dissent: { type: 'string' },
    what_changed_after_factcheck: { type: 'string' },
  },
}
const judge = await agent(
  `You are the Supreme Judge of the existence-review panel. Arbitrate into a decisive per-artifact verdict table. The user explicitly invited KILL verdicts — do NOT default to "everything is fine"; if evidence supports KILL/CONSOLIDATE/PIVOT, say so plainly. But do not manufacture drama: where daily use or VERIFIED differentiation justifies KEEP, say KEEP with confidence.\n\n${CONTEXT}\n\nROUND-0 MATRIX + TAKES:\n${digest}\n\nDEBATE (changes/holds/groupthink/new points):\n${JSON.stringify(debate, null, 1)}\n\nCOMPLETENESS AUDIT:\n${JSON.stringify(audit, null, 1)}\n\nCOMPETITIVE FACT-CHECK (verified external reality — OVERRIDES any reviewer claim made from memory):\n${JSON.stringify(factcheck, null, 1)}\n\nRULES: weight the fact-check over reviewer assertions on any conflict; honour asymmetric emphasis (the un-sunk artifact's decision is the centrepiece); preserve dissent rather than averaging it away; for daily-used artifacts rule on coupling, not existence.\n\nFor EVERY artifact, fill the remediation block so the user can act: concrete ordered steps (commands/files, not "consolidate it"), the executor (this skill is recommendation-only — name who runs it: skill-portfolio-audit / skill-sync / git-gh / manual / none), the blast radius (cross-repo citations, install paths, dependents that could break), an effort estimate, and a single read-only verification check that proves the fix landed. A KEEP with no action uses executor "none" / effort "none". Then make consolidation_plan the per-artifact fixes SEQUENCED across the portfolio — cheapest-safest first, any dependent-breaking fix gated behind its verification.`,
  { label: 'supreme-judge', phase: 'Judge', schema: JUDGE_SCHEMA },
)

return { reviews, debate, audit, factcheck, judge, matrix, unverified }
