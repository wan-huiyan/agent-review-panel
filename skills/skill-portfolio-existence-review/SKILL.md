---
name: skill-portfolio-existence-review
description: >
  Decide whether each project in a set should exist at all (skills, plugins, libraries, CLIs,
  dashboards, side projects, product features): KEEP / CONSOLIDATE / KILL / PIVOT verdicts from an adversarial
  panel, rivals WEB-VERIFIED ("is this a skin on a solved problem?"). Also places skills in
  repos. USE WHENEVER the user asks "do my published skills/repos make sense to exist", "should
  I keep / kill / merge this skill", "is my tool redundant with X", "is it just a reskin of an
  existing tool", "audit my skill portfolio strategically", "which of these repos earn their
  keep", "should I keep building this", "is there real differentiation here", "are any of my
  skills pointless", or wants a kill/consolidate call across projects, even if they never say
  "existence". Also when deciding whether to START or KEEP BUILDING something, or when projects
  overlap each other or the wider ecosystem. Placement: "which of my skills should go in repo X",
  "scan my skills and tell me what to add or update in these repos", "where should this new skill
  live", "find skills in the wrong bundle or duplicated across repos", "which repos have stale
  copies of skills I've improved locally", or to reorganize or consolidate a multi-repo skill
  portfolio. NOT for: polishing READMEs/versions or facts; unused skills (/skill-doctor); one
  skill's quality (schliff); syncing installed skills (skill-sync); building a skill
  (skill-creator); reviewing what a plan, diff or document says (agent-review-panel).
author: wan-huiyan
version: 1.3.0
date: 2026-12-24
last_verified: 2026-06-01
---

# Skill Portfolio Existence Review

> **Part of the `roundtable` plugin, next to [agent-review-panel](../agent-review-panel/SKILL.md).** This
> skill is a specialization of that engine: it reuses the adversarial panel architecture (independent
> review, cross-examination, completeness audit, verification, supreme judge), the persona,
> agreement-intensity and reasoning-strategy system, and the sycophancy/groupthink checks. It adapts
> agent-review-panel's **Live-State Claim Discipline** (declarative vs. documentation;
> consensus-doesn't-compound; pre-promotion falsification) into discipline **D1, web-verified
> differentiation**. What this skill adds: the KEEP/CONSOLIDATE/KILL/PIVOT verdicts, the
> differentiation-grounding pre-step, and the five existence personas.

A "project" here is anything that costs effort to keep: a skill, plugin, repo, library, CLI,
dashboard, scheduled job or product feature. The set can be one person's or one team's.

## The one question this skill answers

**"Should each of these projects exist at all?"** — a *strategy* verdict, not a *quality* verdict.
A flawlessly-built skill that shouldn't exist still shouldn't exist. This skill judges projects on
**redundancy, differentiation/moat, maintenance cost for whoever maintains them, coherence of grouping,
and "does it earn its keep"** — and renders a decisive **KEEP / CONSOLIDATE / KILL / PIVOT** verdict
per project, plus a portfolio-level consolidation plan.

The two things that make this review sharp — and that no sibling skill does — are:
1. **Web-verified differentiation against the outside world.** Every "this is unique" / "this is just
   X with a skin" claim is checked against the *current* feature set of real competitor tools, not
   asserted from memory. This is where most existence verdicts are won or lost.
2. **A forced kill/consolidate verdict.** The user is explicitly inviting "should this die?" — so the
   output is a verdict table, not a polite summary. Panels drift toward "everything's fine"; this
   skill fights that.

## When to use this, and when not

| If the question is… | Use |
|---|---|
| **Should this exist at all? Is it redundant / a reskin / worth my time?** | **this skill** |
| **Which repo should this skill live in? Which published copy is stale?** | this skill, [Placement](#placement-which-repo-a-skill-belongs-in) |
| Is each project *well-built*? (READMEs, factual errors, versions) | a normal edit or code review |
| Is this plan, diff or document *right*? | `agent-review-panel` |
| Which skills are *unused / dormant*? | `/skill-doctor` (built into Claude Code) |
| How structurally good is *one* skill? | `schliff` |
| Build or publish a *new* skill | `skill-creator` |

If the user's ask blends axes ("audit my portfolio"), name the axes and confirm which one they want
before launching — existence review is expensive and answers a specific question.

## Placement: which repo a skill belongs in

A second, separate job: map a set of authored skills onto the repos that should hold them, as ADD /
UPDATE (with direction) / CROSS-LINK lists per repo. It changes no repo.

**Read [`references/placement.md`](references/placement.md) only when placement is asked**: where a skill
should live, what to add or update in a repo, or which skills are duplicated, misplaced or stale across
repos. Then follow that file and skip the verdict workflow below.

## The verdict vocabulary (use exactly these)

- **KEEP** — earns its existence as-is.
- **CONSOLIDATE** — should be merged into / absorbed by another project, or its *publication surface*
  collapsed (e.g. retire a duplicate marketplace, keep the repo).
- **KILL** — should not exist; a better tool or a one-liner makes it unnecessary.
- **PIVOT** — has a reason to exist but is aimed wrong; reframe/refocus/rename/re-scope.

Pair each verdict with a **confidence** (high/medium/low) and the **single most important next action**.

## Workflow

This is a multi-agent adversarial panel of **at most 9 agents**: 5 reviewers, 1 cross-examiner,
1 web fact-checker and 1 judge (8), plus one relaunch of the analyst if its specialist type is missing.

The fastest path is the bundled Workflow template **`scripts/existence_review_workflow.js`** (in this
skill's folder). Run it with the Workflow tool, passing `args = { contextBrief, artifacts }`:
`artifacts` is the list of project names, and `contextBrief` is the Phase-1 grounded brief. Build the
brief first; the script refuses to start without it.

Fallbacks:

- **The specialist analyst type is not installed** (`voltagent-research:competitive-analyst` comes from
  an optional third-party plugin): use the default agent. The script does this by itself.
- **No Workflow tool:** run the same phases with the Agent tool, using the personas and schema in
  `references/method.md`, and keep to the same 9-agent ceiling. Do not hand the run to
  `agent-review-panel`: its full protocol launches more agents than that.
- **No web tool:** say at the top of the report that no claim about another tool was verified, and do
  not issue a KILL or CONSOLIDATE that rests on such a claim.

Read `references/method.md` before launching; the script is the operational form of it.

### Phase 1 — Gather & ground (orchestrator, before any reviewer)

1. **Enumerate the projects.** Get the list from the user or `gh repo list`. For each, find the
   local clone (or `gh repo clone` read-only) and read the high-signal files: README, package or plugin
   manifest, `SKILL.md` frontmatter. For a feature inside a larger product, read its code and docs. Classify
   each: skill / plugin-bundle / library / CLI / app / feature / docs.
2. **Reconcile PUBLISHED vs LOCAL state.** For anything published, the default branch is ground truth, not your local
   checkout — a stale clone will make you miscount plugins or flag shipped code as missing. Pull the
   manifest from the remote (`gh api repos/<owner>/<repo>/contents/...`) and note any drift
   (local-behind, manifest text vs actual contents). See discipline D5.
3. **Map overlap inside the portfolio honestly.** When two projects look similar, read what each
   *actually computes/outputs* — a shared *data source* is not a shared *output*. Don't assert
   self-overlap you haven't verified.
4. **Pre-ground the differentiating facts (do NOT skip — this is the load-bearing step).** For each
   project, identify its competitive space and **web-verify the incumbent/competitor tools** that
   might make it redundant. Capture the real, current feature sets *before* reviewers opine, so the
   panel reasons from fact, not from a model's stale memory of a tool. See discipline D1.
5. **Apply the public-vs-private reframe.** Confirm whether each project is actually public, private,
   WIP, or audience-of-one. A private/personal tool is NOT judged like a public product competing for
   users — the bar changes from "does it beat the incumbent" to "is it worth my build time." See D3.
6. **Weight asymmetrically.** Spend the sharpest thinking on projects whose existence is still *un-sunk*
   (in-progress, "should I keep building this") and on the cleanest redundancies. Projects the user
   *uses daily* are settled by revealed preference — for those, review the *coupling*, not the
   existence. See D4.

Compile a fact-grounded brief and hand it to every reviewer.

### Phase 2 — Existence-pinned panel (parallel)

Launch the five existence personas (full prompts + reasoning strategies in `references/method.md`):
**Product Strategist · Portfolio/Architecture Critic · Sustainability/Maintenance Risk Assessor ·
Devil's-Advocate (explicit KILL/CONSOLIDATE mandate) · Competitive Analyst (web-verifies
differentiation).** Each returns a per-project verdict + rationale **pinned to existence, not
quality** + the strongest argument against its own verdict (steelman). Force every external/competitor
claim to be tagged with its basis (web-verified / read-repo / UNVERIFIED-from-memory).

### Phase 3 — Cross-check (one agent)

One cross-examiner reads every reviewer's verdicts. It names the disagreements and their crux,
**scrutinizes easy unanimous KEEPs** (agreement reached by reflex is the panel's most dangerous failure
mode), flags verdicts reached off the same lines without independent checking, and looks for
existence-relevant angles the panel missed (discoverability, the public-vs-private frame, whether a
standalone project should fold into an existing one). This is not a debate between the reviewers: they
do not answer each other. Call it a cross-check in the report.

### Phase 4 — Competitive fact-check (web, alongside Phase 3)

A web-enabled fact-checker independently verifies the discriminating external claims the verdicts rest
on. Reverse any claim asserted from memory that the evidence contradicts. This is where "it's a skin on
a solved problem" is confirmed or refuted with sources.

### Phase 5 — Supreme judge

Synthesize into a **forced per-project verdict table** + consolidation plan + preserved dissent.
Weight the fact-check over reviewer assertions wherever they conflict. Do not default to "all fine";
do not manufacture drama either — where daily use or verified differentiation justifies KEEP, say so.

### Phase 6 — Output

Write `existence_review_report.md` (and optionally an HTML dashboard). Use the template in
`references/method.md`. **If anything did not run or could not be checked** (the script returns it in
`weakened`), put that list at the very top of the report under **Weakened run**. Always include: the
verdict table, the round-0 vote matrix, per-project reasoning + key action, the consolidation plan, preserved dissent, and a "what the fact-check changed"
note. Preserve the full panel output to `state/` for the audit trail.

## Core disciplines (the non-negotiables)

These are what separate a real existence verdict from a vibe. Full detail + worked examples in
`references/method.md`.

- **D1 — Web-verify differentiation; never assert a competitor's features from memory.** External tools
  change weekly. A "this is unique" or "this is redundant with X" verdict that rests on un-verified
  memory is worthless — it's the exact failure this skill exists to prevent.
- **D2 — Pin to existence, not quality.** The moment a reviewer grades README polish or code structure,
  redirect. Quality is a separate job.
- **D3 — Public vs private reframe.** Judge a private/personal/WIP tool by "worth my build time," not
  "beats the incumbent." Confirm the project's actual audience before ruling.
- **D4 — Asymmetric weighting + revealed preference.** Un-sunk/in-progress decisions get the deepest
  scrutiny; daily-used projects are existence-settled — review their coupling instead.
- **D5 — Published state is ground truth, not your local checkout.** Reconcile remote manifest vs local
  before any "contains N / is missing X" finding.
- **D6 — "Demote or delete," not just delete.** A commodity feature that re-skins an incumbent doesn't
  have to be deleted — often the right call is "keep it but stop leading with it / stop investing in
  it." Aesthetic is delight, not a moat: distinctive ≠ defensible.
- **D7 — A shared base model means correlated blind spots.** State this limitation in the report; the
  cross-check + fact-check exist to counter it.

## Output: report structure (summary — full template in references/method.md)

```
# Portfolio Existence Review — should these exist at all?
**Reviewed:** … | **Date:** … | **Panel:** N reviewers + cross-examiner + fact-checker + judge
**Headline verdict + existence-coherence score (0–10)**
## Verdict table  (project | verdict | confidence | one line)
## How the panel voted  (round-0 matrix → judge)
## Per-project verdicts  (reasoning pinned to existence + key action + Recommended Fix)
## Portfolio consolidation plan  (sequenced, with executor + verification per step)
## Why you can trust this  (fact-check reversals + limitations)
```

### Recommended Fix per verdict (v1.1)

A verdict the user can't act on is half a deliverable. Every non-KEEP verdict (and any KEEP that
carries a hardening action) MUST ship a **Recommended Fix** block so the user knows *exactly* what to
do, what it risks, and how to confirm it worked:

- **steps** — the concrete, ordered actions (not "consolidate it" but "1. confirm single-plugin
  install resolves; 2. `gh repo edit … ` / delete the duplicate marketplace; 3. update the citation in
  `<file:line>`").
- **executor** — *who runs it.* This skill is recommendation-only; name the tool/skill/manual path that
  actually performs the fix (`git`/`gh` for repo ops, a manual edit, or a tool the user actually has).
- **blast_radius** — what else it touches and what could break (cross-repo citations, install paths,
  dependents, open PRs). This is where a careless CONSOLIDATE/KILL bites.
- **effort** — S / M / L, so the user can sequence.
- **verification** — the single check that proves the fix landed (e.g., "marketplace install still
  resolves", "the cited URL still 200s", "CI green"). Mirrors the disciplines: don't claim done unverified.

Per-verdict fix patterns + worked examples are in `references/method.md` (§7). The Portfolio
Consolidation Plan orders these fixes across the whole portfolio (cheapest-safest first; anything that
could break a dependent gated behind its verification).

This skill is **read-only / recommendation**: it renders verdicts, a per-finding Recommended Fix, and a
sequenced plan — it does **not** implement the changes. Each fix names its executor so the handoff is
explicit (`git` / `gh` / manual / a named tool).

## Example

[README.md](README.md) shows five verdicts that changed once someone checked a public source.
