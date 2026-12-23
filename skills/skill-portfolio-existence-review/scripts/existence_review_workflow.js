// Reusable Workflow template for skill-portfolio-existence-review.
// Run via the Workflow tool. Pass `args` = { contextBrief: string, artifacts: string[] }
//   - contextBrief: the Phase-1 fact-grounded brief (project descriptions, classifications,
//     PUBLISHED-vs-local reconciliation, pre-grounded competitor facts, public/private status,
//     asymmetric-emphasis note). THIS IS LOAD-BEARING — build it before launching (see SKILL.md Phase 1).
//   - artifacts: the names of the projects under review (used to size the verdict schema).
// It refuses to start if either is missing.
// Agents launched: 8 (5 reviewers, 1 cross-check, 1 web fact-check, 1 judge), 9 if the
// specialist analyst type is not installed and the analyst is launched again without it.
// The result carries `weakened`: what did not run or could not be checked. The orchestrator
// writes the returned object to existence_review_report.md (+ optional HTML), puts
// `weakened` at the top of the report, and keeps the raw panel output under state/.
// See references/method.md for the report template.
//
// This template encodes the disciplines D1–D7. Do NOT delete the fact-check phase or the
// external_claims basis-tagging — they are what make an existence verdict trustworthy.

export const meta = {
  name: 'skill-portfolio-existence-review',
  description: 'Existence/strategy audit: should each project in a set exist at all? Per-project KEEP/CONSOLIDATE/KILL/PIVOT.',
  phases: [
    { title: 'Review', detail: 'existence-pinned reviewers in parallel' },
    { title: 'Check', detail: 'one cross-examiner (disagreements, groupthink, missed angles) + web fact-check' },
    { title: 'Judge', detail: 'forced per-project verdict table' },
  ],
}

const CONTEXT = args && typeof args.contextBrief === 'string' ? args.contextBrief.trim() : ''
const ARTIFACTS = args && Array.isArray(args.artifacts) ? args.artifacts.filter((a) => typeof a === 'string' && a.trim()) : []
if (!CONTEXT) throw new Error('No contextBrief passed. Build the Phase-1 grounded brief first; see SKILL.md.')
if (!ARTIFACTS.length) throw new Error('No artifacts passed. Pass the names of the projects under review.')
const N = ARTIFACTS.length
const SPECIALIST = 'voltagent-research:competitive-analyst'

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
    highest_value_take: { type: 'string', description: 'deep differentiation/keep-building take on the un-sunk / highest-emphasis project' },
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
    lens: 'First-principles. Does each project serve a real, DISTINCT job-to-be-done, or is it portfolio sprawl driven by the joy of building? Who is the user (the author? the public? both)? For a solo maintainer publishing publicly, what is the actual utility/adoption case for each?' },
  { slug: 'portfolio-architect', name: 'Portfolio / Architecture Critic', intensity: '50%',
    lens: 'Backward from "what would a clean portfolio look like". Redundancy (same thing in two places), coupling (A hard-depends on B in another repo), and the RIGHT UNIT OF DISTRIBUTION (standalone repo vs bundle plugin vs sub-track). Is a bundle one coherent thing or two stapled together?' },
  { slug: 'sustainability-risk', name: 'Sustainability / Maintenance Risk Assessor', intensity: '30%',
    lens: 'Failure-mode simulation. Quantify the ongoing COST of existence for ONE human: each standalone repo = its own CI/releases/version-bump/issues; each sync action = a drift surface; a web app = a whole dep/build chain vs a markdown skill. What rots first when the maintainer gets busy? A project that will silently rot is a liability.' },
  { slug: 'devils-advocate', name: "Devil's Advocate (Delete-It-All)", intensity: '20%',
    lens: 'MANDATE: argue the strongest case to KILL or CONSOLIDATE every project. Default to KILL; make each KEEP be earned. For each: what is the laziest alternative that makes it unnecessary (an existing tool, a one-liner, a manual habit, a single combined repo)? Name the sunk-cost fallacy where you see it. You are the antidote to "everything is fine".' },
]

// ---- Phase: Review (5 parallel; Competitive Analyst is web-enabled) ----
phase('Review')
const thunks = PERSONAS.map((p) => () =>
  agent(
    `You are the ${p.name} on an adversarial EXISTENCE-review panel (agreement intensity ${p.intensity}).\n\nYOUR LENS: ${p.lens}\n\n${CONTEXT}\n\nRULES:\n- Give a KEEP/CONSOLIDATE/KILL/PIVOT verdict for ALL projects, each pinned to the EXISTENCE axis (redundancy/differentiation/maintenance/coherence/earns-its-keep) — NOT quality (README polish, code, versions).\n- Tag every claim about an EXTERNAL tool or LIVE state in external_claims with its basis; if you only "know" it from training data, mark it UNVERIFIED-from-memory — do not state it as fact.\n- Honour the brief's asymmetric emphasis: sharpest thinking on the un-sunk / in-progress project and the cleanest redundancies; for daily-used projects, rule on COUPLING not existence.\n- For each verdict include the strongest argument AGAINST your own position.`,
    { label: `review:${p.slug}`, phase: 'Review', schema: REVIEW_SCHEMA },
  ),
)
thunks.push(async () => {
  const prompt = `You are the Competitive Analyst on an adversarial EXISTENCE-review panel. Rule on DIFFERENTIATION / MOAT: does each project exist in a space where it has a defensible reason to exist, or is it a reinvention of something better that already exists?\n\n${CONTEXT}\n\nYOU MUST WEB-VERIFY, NOT ASSUME. Use WebSearch/WebFetch to check the real CURRENT feature sets of any competitor/external tools that might make a project redundant. A differentiation verdict resting on unverified memory is worthless — that is the exact failure this role prevents. Tag every external claim's basis. Concentrate your sharpest analysis on the un-sunk / highest-emphasis project. Give KEEP/CONSOLIDATE/KILL/PIVOT for all, with the evidence behind each differentiation call in highest_value_take. Set persona to competitive-analyst.`
  const opts = { label: 'review:competitive-analyst', phase: 'Review', schema: REVIEW_SCHEMA }
  // The specialist type comes from an optional third-party plugin. Without it, use the default agent.
  let result = null
  try {
    result = await agent(prompt, { ...opts, agentType: SPECIALIST })
  } catch (error) {
    log(`${SPECIALIST} is not available (${error.message}). Using the default agent.`)
  }
  return result || agent(prompt, opts)
})
const returned = await parallel(thunks)
const slugs = [...PERSONAS.map((p) => p.slug), 'competitive-analyst']
const weakened = slugs.filter((_, i) => !returned[i]).map((slug) => `Reviewer ${slug} returned nothing.`)
const reviews = returned.filter(Boolean)
if (!reviews.length) throw new Error('No reviewer returned a result, so there is nothing to judge.')

const matrix = reviews.map((r) => ({
  persona: r.persona,
  verdicts: r.verdicts.map((v) => `${v.artifact}:${v.verdict}(${v.confidence})`).join(' | '),
  highest_value_take: r.highest_value_take,
  cross: r.cross_cutting,
}))
const unverified = reviews.flatMap((r) => (r.external_claims || []).filter((c) => c.basis === 'UNVERIFIED-from-memory').map((c) => `[${r.persona}] ${c.claim}`))
const digest = JSON.stringify({ matrix, unverified }, null, 1)
log(`Round 0: ${reviews.length} reviewers, ${unverified.length} unverified external claims flagged for fact-check.`)

// ---- Phase: Check (one cross-examiner + one web fact-check, parallel) ----
phase('Check')
const CROSS_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['disagreements', 'groupthink_flags', 'missed_angles', 'overlooked_kill_or_consolidate_case', 'unexamined_risks'],
  properties: {
    disagreements: { type: 'array', items: { type: 'string' }, description: 'where reviewers disagree, the crux, and which side has the better evidence' },
    groupthink_flags: { type: 'array', items: { type: 'string' }, description: 'verdicts agreed TOO easily, via shared bias or off the same lines — especially easy KEEPs' },
    missed_angles: { type: 'array', items: { type: 'string' } },
    overlooked_kill_or_consolidate_case: { type: 'string' },
    unexamined_risks: { type: 'array', items: { type: 'string' } },
  },
}
const FACTCHECK_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['web_access', 'claims_checked', 'differentiation_verdict'],
  properties: {
    web_access: { type: 'boolean', description: 'true only if at least one web search or page fetch actually returned content' },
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
    differentiation_verdict: { type: 'string', description: 'evidence-based: is each project differentiated enough to exist?' },
  },
}
const [cross, factcheck] = await parallel([
  () => agent(
    `You are the Cross-examiner and Completeness Auditor of the existence-review panel. You do NOT re-grade.\n\n${CONTEXT}\n\nRound-0 verdict matrix + each reviewer's highest-value take + the UNVERIFIED claims:\n${digest}\n\n1. Where do the reviewers disagree, and what is the precise crux?\n2. FLAG GROUPTHINK — did the panel converge too easily, via shared bias, or by all reading the same lines? Scrutinise easy KEEPs hardest.\n3. Find what the panel MISSED about whether these projects should exist: discoverability and install friction; public-product-vs-private-tool framing; whether a standalone project should fold into an existing sibling that already does the work; whether a bundle's contents have outgrown its name; references between projects that make a "redundant" one actually needed. Surface the strongest KILL/CONSOLIDATE case the panel under-weighted.\nStay pinned to EXISTENCE, not quality.`,
    { label: 'cross-check', phase: 'Check', schema: CROSS_SCHEMA },
  ),
  () => agent(
    `You are the Fact Verifier for the existence-review panel. Independently VERIFY the discriminating external claims these verdicts rest on, using WebSearch/WebFetch and reading the projects' local source where relevant.\n\n${CONTEXT}\n\nRound-0 verdicts:\n${digest}\n\nVerify especially: any incumbent/competitor whose existence would make a project redundant (check its CURRENT feature set at its repo/docs); any "this is unique" or "this is just X" claim; and re-check these claims reviewers asserted from memory:\n${unverified.length ? unverified.map((c, i) => `${i + 1}. ${c}`).join('\n') : '(none flagged)'}\n\nFor each: CONFIRMED / REFUTED / PARTIAL / INCONCLUSIVE with evidence + source URL. Then give an evidence-based differentiation_verdict per contested project. If you have no web tool or every request fails, set web_access to false and mark those claims INCONCLUSIVE — never answer from memory.`,
    { label: 'competitive-factcheck', phase: 'Check', schema: FACTCHECK_SCHEMA, agentType: 'general-purpose' },
  ),
])
if (!cross) weakened.push('The cross-check did not run: disagreements and groupthink were not examined.')
if (!factcheck) weakened.push('The web check did not run: no claim about another tool has been verified.')
else if (!factcheck.web_access) weakened.push('The web check had no web access: no claim about another tool has been verified.')
else if (!factcheck.claims_checked.length) weakened.push('The web check checked no claims.')
else if (factcheck.claims_checked.every((c) => c.verdict === 'INCONCLUSIVE')) weakened.push('The web check settled no claim: every one was inconclusive.')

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
              executor: { type: 'string', description: 'who runs it: git/gh | manual | the name of a tool the user actually has | none (KEEP w/ no action)' },
              blast_radius: { type: 'string', description: 'what else it touches / could break (citations, installs, dependents, open PRs)' },
              effort: { type: 'string', enum: ['S', 'M', 'L', 'none'] },
              verification: { type: 'string', description: 'the single read-only check that proves the fix landed' },
            },
          },
        },
      },
    },
    highest_value_decision: { type: 'string', description: 'detailed keep/pivot/kill call on the un-sunk project + the minimum bar that would justify it' },
    consolidation_plan: { type: 'array', items: { type: 'string' } },
    preserved_dissent: { type: 'string' },
    what_changed_after_factcheck: { type: 'string' },
  },
}
const judge = await agent(
  `You are the Supreme Judge of the existence-review panel. Arbitrate into a decisive per-project verdict table. The user explicitly invited KILL verdicts — do NOT default to "everything is fine"; if evidence supports KILL/CONSOLIDATE/PIVOT, say so plainly. But do not manufacture drama: where daily use or VERIFIED differentiation justifies KEEP, say KEEP with confidence.\n\n${CONTEXT}\n\nROUND-0 MATRIX + TAKES:\n${digest}\n\nCROSS-CHECK (disagreements/groupthink/missed angles):\n${JSON.stringify(cross, null, 1)}\n\nCOMPETITIVE FACT-CHECK (verified external reality — OVERRIDES any reviewer claim made from memory):\n${JSON.stringify(factcheck, null, 1)}\n\nWHAT DID NOT RUN OR COULD NOT BE CHECKED:\n${weakened.length ? weakened.join('\n') : '(nothing)'}\nIf that list is not empty, begin headline_verdict with "Weakened run:", say what is missing, and lower the confidence of the verdicts it affects.\n\nRULES: weight the fact-check over reviewer assertions on any conflict; honour asymmetric emphasis (the un-sunk project's decision is the centrepiece); preserve dissent rather than averaging it away; for daily-used projects rule on coupling, not existence.\n\nFor EVERY project, fill the remediation block so the user can act: concrete ordered steps (commands/files, not "consolidate it"), the executor (this skill is recommendation-only — name who runs it: git-gh / manual / a tool the user actually has / none), the blast radius (cross-repo citations, install paths, dependents that could break), an effort estimate, and a single read-only verification check that proves the fix landed. A KEEP with no action uses executor "none" / effort "none". Then make consolidation_plan the per-project fixes SEQUENCED across the portfolio — cheapest-safest first, any dependent-breaking fix gated behind its verification.`,
  { label: 'supreme-judge', phase: 'Judge', schema: JUDGE_SCHEMA },
)

if (!judge) throw new Error('The judge returned nothing, so there is no verdict table.')

return { weakened, reviews, cross, factcheck, judge, matrix, unverified }
