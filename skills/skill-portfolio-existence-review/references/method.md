# Method: personas, schema, disciplines, report template

> **Lineage — part of the `roundtable` plugin, next to agent-review-panel.** The panel pipeline below
> (independent review → cross-examination → completeness audit → verification → supreme judge), the
> persona/agreement-intensity/reasoning-strategy system, and the sycophancy/groupthink checks are
> agent-review-panel's. Discipline D1 (web-verified differentiation) is a port of that skill's
> **Live-State Claim Discipline**, and the Recommended-Fix block (§7) mirrors its "Fix Recommendation"
> card. This skill specializes that engine to the existence axis.

Field names keep the word `artifact`: it means one project in the set under review.

Table of contents:
1. The five existence personas (reviewer prompts + reasoning strategies)
2. Verdict schema (structured output)
3. The seven disciplines, with worked examples
4. Judge prompt skeleton
5. Report template
6. Worked end-to-end example (the review this skill was distilled from)
7. Recommended-Fix patterns per verdict (v1.1)

---

## 1. The five existence personas

All reviewers are **pinned to the existence axis** (redundancy / differentiation / maintenance cost /
coherence / earns-its-keep) and **explicitly told NOT to grade quality** (README polish, code,
versions). Each gives a verdict for every artifact + the strongest argument against its own verdict.
Launch them with `model: "opus"` (or inherit an Opus session). Give every reviewer the Phase-1
fact-grounded brief and the local repo paths.

| Persona | Intensity | Reasoning strategy | Lens |
|---|---|---|---|
| **Product Strategist** | 50% | First-principles | Does each artifact serve a real, distinct job-to-be-done, or is it portfolio sprawl driven by the joy of building? Who is the user (the author? the public? both)? |
| **Portfolio / Architecture Critic** | 50% | Backward (from "what would a clean portfolio look like") | Redundancy (same thing in two places), coupling (A hard-depends on B in another repo), and the right UNIT OF DISTRIBUTION (standalone repo vs bundle plugin vs sub-track). Is a bundle one coherent thing or two stapled together? |
| **Sustainability / Maintenance Risk** | 30% | Failure-mode simulation | The ongoing COST of existence for ONE human. Each standalone repo = its own CI/releases/version-bump/issues; each sync action = a drift surface; a web app = a whole dep/build chain vs a markdown skill. What rots first when the maintainer gets busy? |
| **Devil's Advocate (Delete-It-All)** | 20% | Analogical (known failure patterns) | MANDATE: argue the strongest case to KILL or CONSOLIDATE every artifact. Default to KILL; make each KEEP be earned. What's the laziest alternative that makes this unnecessary (an existing tool, a one-liner, a manual habit)? Name the sunk-cost fallacy. |
| **Competitive Analyst** | — | Adversarial verification | Rule on DIFFERENTIATION / MOAT. **Must WEB-VERIFY** the real current feature sets of competitor/external tools — never assert from memory. The core question: is each artifact defensibly different, or a reinvention of something better that already exists? Concentrate on the un-sunk / highest-value artifacts. |

Use a web-tool-capable agent for the Competitive Analyst and the fact-checker. The default
`general-purpose` agent is enough. `voltagent-research:competitive-analyst` comes from an optional
third-party plugin: use it only if it is installed, and fall back to the default agent if it is not.
Everyone else can be the default reviewer.

**Agent ceiling: 9.** Five reviewers, one cross-examiner (who also does the completeness audit), one
fact-checker and one judge make eight; the ninth is the analyst's relaunch without the specialist type.

---

## 2. Verdict schema (structured output)

Per-reviewer (Phase 2):
```json
{
  "persona": "string",
  "verdicts": [
    {
      "artifact": "string",
      "verdict": "KEEP | CONSOLIDATE | KILL | PIVOT",
      "confidence": "high | medium | low",
      "rationale": "pinned to existence axis, <=120 words",
      "steelman_against_self": "strongest argument AGAINST my own verdict, <=50 words"
    }
  ],
  "highest_value_artifact_take": "deep differentiation/keep-building take on the un-sunk artifact",
  "cross_cutting": "one portfolio-level observation",
  "external_claims": [
    { "claim": "string", "basis": "web-verified | read-repo-file | verified-from-brief | UNVERIFIED-from-memory" }
  ]
}
```

Judge (Phase 5):
```json
{
  "headline_verdict": "3-5 sentences",
  "existence_coherence_score": 0,
  "per_artifact": [
    {
      "artifact": "", "verdict": "", "confidence": "", "one_line": "", "reasoning": "", "key_action": "",
      "remediation": {
        "steps": ["ordered concrete actions — commands/files, not 'consolidate it'"],
        "executor": "who runs it: git/gh | manual | a tool the user actually has | none",
        "blast_radius": "what else it touches / could break (citations, installs, dependents, open PRs)",
        "effort": "S | M | L",
        "verification": "the single check that proves the fix landed"
      }
    }
  ],
  "highest_value_decision": "detailed keep/pivot/kill call with the minimum bar that would justify it",
  "consolidation_plan": ["concrete portfolio-level restructure steps"],
  "preserved_dissent": "minority views worth NOT averaging away",
  "what_changed_after_factcheck": "how verification moved any verdict"
}
```

The `external_claims` + `basis` tagging is the mechanism that routes UNVERIFIED claims to the
Phase-4 fact-checker. Collect every `UNVERIFIED-from-memory` claim and verify it before the judge rules.

---

## 3. The seven disciplines, with worked examples

**D1 — Web-verify differentiation; never assert a competitor's features from memory.**
*Example:* a reviewer claimed a cost dashboard's "recompute cost from tokens" was a unique edge. The
fact-check found the incumbent (`ccusage --mode calculate`) already does it → claim REFUTED, that
differentiator struck. Another reviewer feared a competitor's "contribution graph" → fact-check found
it visualizes *token volume*, not outcomes → REFUTED as a threat. Verdicts must move on verified facts.

**D2 — Pin to existence, not quality.** If a reviewer writes "the README is missing a screenshot,"
that is a quality finding, not an existence finding. Redirect to "would a user ever
discover/choose this" — discoverability bears on existence; polish doesn't.

**D3 — Public vs private reframe.** *Example:* a tool was reviewed as if it competed with public
incumbents — but it was a PRIVATE repo, audience-of-one, public-flip deferred. That collapses the
"must beat ccusage" critique to "is it worth my build time vs running ccusage." Always confirm the
real audience first; it changes the bar.

**D4 — Asymmetric weighting + revealed preference.** A skill the user runs at the end of *every*
session is existence-settled — don't relitigate whether it should exist; review whether it's
over-coupled. Spend the freed cycles on the in-progress artifact whose build decision is still live.

**D5 — Published state is ground truth, not your local checkout.** *Example:* a local clone showed a
bundle with 5 plugins and a manifest reading "Five skills"; the published `main` had 6 (a plugin added
after the clone). Reconcile via `gh api .../contents` before any "contains N / is missing X" finding,
or you'll ship a confidently-wrong count.

**D6 — "Demote or delete," not just delete.** A commodity feature that re-skins an incumbent needn't
die — often "keep it, stop leading with it, stop investing in it" is the right call. Aesthetic
(e.g. a distinctive visual style) is genuine delight-value for a personal/showcase tool but is **not a
moat** — it's trivially copied. Distinctive ≠ defensible. Say which one you mean.

**D7 — Shared base model → correlated blind spots.** All reviewers share a base model, so they can be
wrong the same way. State this in the report. The completeness audit + fact-check are the counter; the
cross-check's groupthink flag catches reflex consensus.

**Bonus discipline — verify, don't trust your own narration.** When a harness/system-reminder says a
file "was modified," it shows the *changed* lines, not a guarantee about the rest. Diff against your
own earlier read before asserting *what* changed or attributing intent to it. (See lesson
`L-System-Reminder-Partial-Diff-Misattribution`.)

---

## 4. Judge prompt skeleton

> You are the Supreme Judge of an existence-review panel. Arbitrate into a decisive per-artifact
> verdict table. The user explicitly invited KILL verdicts — do NOT default to "everything is fine";
> if the evidence supports KILL/CONSOLIDATE/PIVOT, say so plainly. But don't manufacture drama: where
> daily use or *verified* differentiation justifies KEEP, say KEEP with confidence.
> Inputs: the round-0 verdict matrix, the cross-check (disagreements, groupthink, missed angles),
> the competitive fact-check, and the list of anything that did not run. **Weight the fact-check over any reviewer claim made from memory.**
> Honour asymmetric emphasis (the un-sunk artifact's decision is the centrepiece). Preserve dissent
> rather than averaging it away. For daily-used artifacts, rule on coupling, not existence.

---

## 5. Report template

```markdown
# Portfolio Existence Review — should these exist at all?
**Reviewed:** {artifacts}  |  **Date:** {date}
**Weakened run:** {what did not run or could not be checked, or delete this line}
**Panel:** {N} existence-pinned reviewers + cross-examiner + competitive fact-checker + judge
**Review axis:** should-this-exist (redundancy / differentiation / solo-maintainer cost / coherence) — NOT quality
**Headline verdict:** {3-5 sentences}  |  **Existence-coherence: {X}/10**

## Verdict table
| Artifact | Verdict | Confidence | One line |

## How the panel voted (round 0 → judge)
| Reviewer | artifact-1 | artifact-2 | … |

## Per-artifact verdicts
### {artifact} — {VERDICT} (confidence)
{reasoning pinned to existence} · **Action:** {single most important next step}

**Recommended fix** *(non-KEEP, or KEEP with a hardening action)*
1. {step} 2. {step} … · **Executor:** {tool/skill/manual} · **Blast radius:** {what could break} · **Effort:** {S/M/L} · **Verify:** {the check that proves it landed}

## Portfolio consolidation plan
{the per-artifact fixes above, SEQUENCED across the portfolio: cheapest-safest first; anything that could break a dependent gated behind its Verify check. Each line: step · executor · verify.}

## Why you can trust this
{fact-check reversals: claims the verification killed/confirmed} · {limitation: shared base model}
```

Add a dated **Addendum** if facts change after the review (e.g. you learn an artifact is private, or a
parallel session resolves an open question) — don't silently rewrite the verdict; append the delta.

---

## 6. Worked end-to-end example (what this skill was distilled from)

A four-artifact review (three published skill repos + one in-progress dashboard app):

- **Bundle** → PIVOT: a marketplace named for one concern had quietly grown a second, differently-aimed
  sub-track; the name hid half the contents from the audience that wanted them → split it.
- **Standalone skill duplicated inside the bundle** → CONSOLIDATE: byte-identical in two published
  marketplaces; single-plugin install confirmed → retire the duplicate publication, keep the repo as
  canonical source (a cross-repo citation made deleting the repo unsafe — CONSOLIDATE ≠ KILL).
- **Daily-driver skill** → KEEP (D4): existence settled by use; confidence haircut for one unguarded
  coupling seam the panel reached by reflex-consensus (groupthink flag).
- **In-progress dashboard app** (the un-sunk decision, highest emphasis) → PIVOT: fact-check (D1)
  showed its cost-dashboard surface was table-stakes vs incumbents; the one real moat was a narrow,
  uncontested capability. The public-vs-private reframe (D3) — it was private, audience-of-one — then
  softened the verdict from "must beat the incumbent" to "lean into the differentiated half." The
  panel reversed three of its own would-be findings under fact-check (a hallucinated dependency count,
  a mis-identified competitor threat, a "cheap deletion" that was actually a re-architecture) — proof
  the verification layer (D7) was doing work, not rubber-stamping consensus.

The lesson encoded across all four: the verdict is only as good as the facts under it — ground the
differentiation before the panel opines, and let independent verification overrule consensus.

---

## 7. Recommended-Fix patterns per verdict (v1.1)

A verdict without an actionable fix is half a deliverable. Each verdict type has a characteristic
remediation shape. Fill the judge's `remediation` block per artifact using these as scaffolding — and
always end with a **verification** check (a verdict's fix is not "done" until a read-only probe
confirms it, mirroring D5).

### KEEP → usually no fix; sometimes a hardening action
If the panel haircut confidence for a coupling/drift seam, emit a small hardening fix, not a no-op.
- *Worked example:* daily-driver skill KEEP, but its inlined taxonomy can silently drift from the
  source. **Fix:** 1. add a lint/CI gate (`two-way-invariant-marker-for-doc-lint`) asserting the
  inlined table matches the canonical source. **Executor:** manual + CI. **Blast radius:** none (additive).
  **Effort:** S. **Verify:** the gate fails on a deliberately-drifted copy.

### CONSOLIDATE → merge/absorb or collapse a duplicate surface — without breaking dependents
The danger is a cross-repo citation or install path that the "redundant" artifact was secretly
load-bearing for. Check dependents BEFORE retiring anything.
- *Worked example:* skill duplicated in two marketplaces. **Fix:** 1. confirm single-plugin install
  resolves from the surviving marketplace; 2. retire the duplicate marketplace publication (keep the
  repo — a `session-handoff` citation links it); 3. update any README/marketplace cross-links.
  **Executor:** `git`/`gh` + manual marketplace edit. **Blast radius:** the cross-repo citation + anyone
  installing from the retired marketplace. **Effort:** M. **Verify:** `gh api …/contents/marketplace.json`
  resolves the surviving one AND the cited URL still 200s.

### KILL → deprecate/archive, don't just `rm` — leave a redirect and check for dependents
- *Worked example:* a skill made obsolete by a free incumbent. **Fix:** 1. grep the portfolio for
  importers/citations; 2. archive the repo (or add a deprecation README pointing at the replacement);
  3. remove it from any aggregating marketplace. **Executor:** `gh repo archive` + manual. **Blast
  radius:** dependents + existing installs (they keep working but go stale). **Effort:** S–M. **Verify:**
  no remaining repo references it; the marketplace no longer lists it.

### PIVOT → reframe/rename/re-scope, with the minimum bar that justifies the new framing
- *Worked example:* bundle whose name no longer matches its contents. **Fix:** 1. split the off-axis
  sub-track into its own correctly-named bundle; 2. rewrite the umbrella description to the remaining
  scope; 3. regenerate the plugin count FROM the tree so manifests can't drift. **Executor:** `git`/`gh`
  + a manual doc rewrite. **Blast radius:** install paths for the moved plugins;
  the umbrella's existing users. **Effort:** L. **Verify:** both marketplaces resolve; counts match the
  tree; moved plugins install from the new home.

### Sequencing into the Portfolio Consolidation Plan
Order all per-artifact fixes cheapest-safest first. Put any fix whose blast radius includes a dependent
AFTER the dependent's own fix, and gate it behind its Verify check. Never sequence a KILL before you've
confirmed (its Verify) that nothing still cites it.
