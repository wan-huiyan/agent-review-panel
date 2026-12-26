<h1 align="center"><img src="docs/readme/banner.svg" width="100%" alt="Agent Review Panel: multi-agent code and plan review for Claude Code"/></h1>

<p align="center">
  <img src="docs/readme/how-it-works.svg" width="720" alt="A small film. A plan says all 12 shops move to a new till this Friday. An avocado, an egg, a slice of toast and a rice ball play four reviewers: Feasibility Analyst, Stakeholder Advocate, Risk Assessor and Devil&#x27;s Advocate. Each reads the plan alone in a booth and pins up a note; two write: no way back. Then they argue about how bad that is, and the avocado gives in: Fair point. A capybara judge in a graduation cap bangs a gavel and writes one verdict: revise, fix it before you start. Next, the reviewers doze, and a report carries a banner: NO-DEBATE, adversarial debate (Phase 5) did not run. Last, you get one list of what to fix, worst first."/>
  <br/><sub>The shop plan is made up. The roles, the severity labels and the <code>[NO-DEBATE]</code> banner are the plugin's own; a real report is <a href="#sample-output">below</a>.</sub>
</p>

<p align="center">
  <a href="https://github.com/wan-huiyan/agent-review-panel/releases"><img src="https://img.shields.io/github/package-json/v/wan-huiyan/agent-review-panel" alt="Version"/></a>
  <a href="https://github.com/wan-huiyan/agent-review-panel/actions/workflows/test.yml"><img src="https://github.com/wan-huiyan/agent-review-panel/actions/workflows/test.yml/badge.svg" alt="Tests"/></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/wan-huiyan/agent-review-panel" alt="license"/></a>
  <a href="https://claude.com/claude-code"><img src="https://img.shields.io/badge/Claude_Code-plugin-orange" alt="Claude Code plugin"/></a>
</p>

> **4–6 AI reviewers read your code, plan or docs separately, debate each other's findings, and a judge writes one verdict with what to fix.** A [Claude Code](https://claude.ai/code) plugin for high-stakes reviews, not routine code review.

- **One reviewer is a strong baseline.** Try that first. This project has not shown that the panel finds more; its own [build notes](HOW_WE_BUILT_THIS.md) call the single agent "surprisingly strong", and all the reviewers are the same model in different roles. A [benchmark](benchmarks/planted-faults/) is prepared and **not yet run**.
- **Price and time.** Roughly **$3–$20** in Opus tokens and **6–15 minutes** a run. Those are estimates; the one full run that was measured [cost $162](#cost--performance).
- **The report is told to say when the review ran in a weakened form.** No debate, skipped stages or budget mode each require a banner at the top (`[NO-DEBATE]`, `COMPRESSED RUN`, `[BUDGET-MODE]`). The model follows these as instructions; no program enforces them.

[![A pixel-art animation: a document walks along a night road through Gather, Review, Debate, Verify, Adjudicate and Report](docs/quest-hero.gif)](https://wan-huiyan.github.io/agent-review-panel/quest/)

<p align="center"><em>▶️ <a href="https://wan-huiyan.github.io/agent-review-panel/quest/">Play the interactive version</a>: pause, replay, jump to any stage. <a href="docs/hero-flow.svg">(static pipeline diagram)</a></em></p>

## Quick Start

```bash
claude plugin marketplace add wan-huiyan/agent-review-panel
claude plugin install roundtable@agent-review-panel
```

Restart your Claude Code session, because skills load at session start. It runs only in Claude Code and the Claude Agent SDK, not in claude.ai chat ([where it works](#surfaces--requirements)).

<details>
<summary>Already inside a Claude Code session? Use the slash-command form</summary>

```
/plugin marketplace add wan-huiyan/agent-review-panel
/plugin install roundtable@agent-review-panel
```

Same effect. Shell form (`claude plugin …`) from the terminal; REPL form (`/plugin …`) from inside Claude Code.
</details>

<a id="usage-examples"></a>
Then ask for a review in your own words, or use the command:

```
> Review this implementation plan from multiple perspectives: docs/my_plan.md

> Red team this deployment strategy

> Have agents debate whether this refactor is worth the complexity

> /roundtable:agent-review-panel
```

With no arguments, the command introduces itself and asks what to review. If you get `unknown command`, see [Troubleshooting](TROUBLESHOOTING.md#after-install-roundtableagent-review-panel-is-not-recognized).

**What you get:** three files, written to your current working directory.

- `review_panel_report.md`: executive summary, consensus, disagreements with the judge's rulings, action items
- `review_panel_process.md`: every reviewer's output, word for word
- `review_panel_report.html`: an interactive dashboard with expandable issue cards, charts and a panel gallery

The same install brings [two more skills](#bundled-skills): one works the findings into your plan, the other asks whether each of your projects should exist.

## Sample output

[![The HTML report: a score, counts by severity, and issue cards that open to show code evidence, who raised it, the debate and the judge's ruling](docs/html-demo.gif)](docs/reviews/2026-05-14-readme/review_panel_report.html)

*The clip shows a [sample report](docs/demo-synthetic-sample.html) on a made-up payment service. Click it for a real one: the panel's review of this README on 2026-05-14.*

That real review gave this page 5/10 and "REVISE". Four reviewers, 13 action items; the full [report](docs/reviews/2026-05-14-readme/review_panel_report.md) and [process log](docs/reviews/2026-05-14-readme/review_panel_process.md) are in the repo, and the page was rewritten after it.

<details>
<summary>Read a shortened excerpt of that report</summary>

```markdown
# Review Panel Report — README.md

**Verdict:** REVISE — substantial edit needed | **Confidence:** Medium-High
**Score:** 5/10 | **Mode:** Exhaustive (pure documentation)

## Executive Summary

The README is factually careful where it counts — install commands, marketplace
handles, slash commands, the test-count claim, and spot-checked anchors all verify
cleanly against the repo. But three problems pull the score to 5/10: the
version/release story is incoherent and actively misleads every current
user, the document is roughly a third too long, and it never shows what a
review actually produces.

## Consensus Points (judge-confirmed)

- Version/release story is broken — all four reviewers, independently.
  package.json declares 3.3.0; the only git tags are up to v3.1.0. The
  "Updating" section tells users to verify against "the latest GitHub
  release" — which resolves to v3.1.0, so every correctly-installed
  v3.3.0 user concludes their install is wrong.  [VERIFIED][CONSENSUS]

## Action Items

| # | Severity | Action                                                       |
|---|----------|--------------------------------------------------------------|
| 1 | P1 [VERIFIED][CONSENSUS] | Fix the version/release story.            |
| 3 | P1 [CONSENSUS]           | Cut ~⅓ length; split audiences.           |
| 4 | P1 [VERIFIED]            | Add a text sample of a real report.       |
```
</details>

<img src="docs/readme/gavel.svg" width="100%" alt=""/>

## When to use it — and when not

**Use a panel for:** high-stakes plans you'd want a second/third/fourth opinion on; security-sensitive code; architecture decisions that are expensive to reverse; docs that have to be right; "I'm too close to this — stress-test it."

**Don't use a panel for** (use a single review or `/review` instead): a quick look before pushing; type-error fixes; routine code review; addressing existing PR comments; "what does this code do?"; deployments; writing tests or docs from scratch.

The key signal is **multiple independent perspectives**. If one opinion would do, you're paying more for nothing. Debate only pays off when reviewers would genuinely change each other's verdicts: security against speed, "is this really a blocker?", merge or don't.

## Why a panel, not a single reviewer?

Ask one reviewer "review this" and you get one perspective. The panel has the same model read your work several times, from assigned, different roles (Correctness Hawk, Security Auditor, Devil's Advocate and others), *before* they see each other's output. Then they debate, claims are checked against the source, and a separate judge settles what is left. A debate reads like this:

> **Feasibility Analyst:** "The `data_available_through` hardcoding is minor — it's documented."
>
> **Risk Assessor:** "Disagree. If stale, the lookforward extends past actual data — model trains on incomplete outcomes — silent false-negative bias."
>
> **Feasibility Analyst (Round 2):** "Valid point. I upgrade this to IMPORTANT."

**Honest caveat:** all reviewers are Claude instances running the same base model. This is structured *self-critique*, not independent verification — unanimous agreement may reflect shared model bias rather than ground truth. The architecture includes anti-groupthink safeguards (blind final scoring, sycophancy detection, correlated-bias warnings) but cannot eliminate the structural limitation. The value is the forced multi-stance discipline plus verification against actual source, not the appearance of disagreement.

## How It Works

**Gather → Review → Debate → Verify → Adjudicate → Report.** Reviewers read alone, rate their own confidence, debate for 1–3 rounds, then each gives a final score without seeing the others'. Other agents check the line citations and every serious finding against the source, and look for what everyone missed. The judge rules on all of it, and any serious finding the judge adds is checked too.

<details>
<summary>All 16 phases and the two gates</summary>

| Stage | Phase | Action |
|---|---|---|
| **Gather** | 1 | Setup — scan sibling dirs, trace references, discover safeguards, detect signals, select personas |
| | 2 | Data Flow Trace (code only) — trace critical path(s), document schemas at each function boundary, flag composition/seam bugs |
| **Review** | 3 | Independent Review — 4–6 reviewers evaluate in parallel (no cross-talk) |
| | 4 | Private Reflection — each reviewer re-reads and rates own confidence |
| **Debate** | 5 | Adversarial Debate (1–3 rounds) — reviewers engage + find new issues |
| | 6 | Round Summarization — distill resolved/unresolved points between rounds |
| | 7 | Blind Final — each reviewer gives final score independently |
| **Verify** | 8 | Completeness Audit — dedicated agent scans for what the panel missed |
| | 9 | Verify Commands — run reviewer grep/read commands for P0/P1 findings (advisory) |
| | 10 | Claim Verification — verify all line-number citations against source |
| | 11 | Severity Verification — read actual code for every P0/P1; downgrade if overstated; web-verify external domain claims |
| | 12 | Tier Assignment — confidence-based draft → judge-advised refinement per dispute |
| | 13 | Targeted Verification — persona-matched agents investigate each dispute point |
| | **13.5** | **Pre-Judge Verification Gate** — orchestrator confirms all phase outputs exist on disk before launching the judge |
| **Adjudicate** | 14 | Supreme Judge — Opus arbitrates everything including verification-round evidence |
| | **14.5** | **Post-Judge Verification Gate** — re-verifies judge-introduced P0/P1 against ground truth (catches judge hallucinations) |
| **Output** | 15 | Triple output: Primary Report (`.md`) + Process History (`.md`) + Expandable-card Dashboard (`.html`) |
| **Merge** | 16 | Multi-Run Merge (optional) — deduplicate findings across runs, score stability, resolve judge divergence |

Phase 15 has three sequential sub-steps (15.1 → 15.2 → 15.3) so the HTML agent can read the already-written markdown and process files from disk.
</details>

## Configuration / Modes

<a id="choosing-a-review-mode"></a>
You pick a mode with words, in any request; there are no shell flags.

| Mode | Say | What changes |
|---|---|---|
| **Default panel** | any "review panel" phrasing, or `/roundtable:agent-review-panel` | 4 reviewers picked for your content, up to 6 when it holds SQL, infrastructure, auth and so on |
| **Budget** | "budget review", or any panel request plus "keep the cost down" | Estimated 20–25% of the cost: 3 Sonnet reviewers, 1 debate round, one Opus judge, only the markdown report. [What you give up](#-where-the-money-actually-goes-measured--and-budget-mode) |
| **Deep research** | "do a deep review of …", or `/roundtable:agent-review-panel deep` | Adds web research for best practices in your field |
| **Multi-run** | `--runs 3`, "run 3 times and merge" | Repeats the panel with other roles, merges the findings and marks how many runs found each, `[K/N RUNS]` |
| **Assessment** | "assess / score this report"; automatic for strategy, copy, pitches and research write-ups | Judges how good the piece is instead of hunting defects. The reviewers first score a throwaway version written with *no input*; any reviewer who does not rate it clearly lower is dropped. Points come off for each weakness, a fatal error scores 0, and it tests whether the text would fit a competitor just as well and whether its facts are still current |
| **Your own roles** | "include a Security Auditor and a Cost Modeler" | Replaces the automatic choice |
| **Data trace depth** | "use Thorough trace" / "use Exhaustive trace" | Code only: follows the top 3 data paths, or all of them, instead of the critical one |

With an early version (2.10), two identical runs on one web app shared [only about 30% of their findings](HOW_WE_BUILT_THIS.md), and each missed a serious bug the other caught. That is what multi-run is for.

**Run it as a skill, not as a Workflow.** In a Workflow / ultracode task the agents never see each other, so there is no debate. The report is then told to open with **`[NO-DEBATE]`** and to cap confidence at Medium, but a Workflow script that stops before the report stage shows no banner at all. The debate-in-Workflow recipe in [`SKILL.md`](skills/agent-review-panel/SKILL.md) brings the debate back but still skips other phases, so its report has to be marked `COMPRESSED RUN`. For a small pull request, `/code-review` is quicker and cheaper.

<img src="docs/readme/gavel.svg" width="100%" alt=""/>

## Cost & Performance

| Content type | Duration | Tokens | Approx $ at current Opus pricing |
|---|---|---|---|
| Docs / README review | ~6 min | ~150k | ~$3 |
| Plan document (small) | ~6–8 min | ~180k | ~$5 |
| Code (4-reviewer, auto Precise) | ~8–10 min | ~250k | ~$10 |
| Code + Exhaustive Data Flow Trace | ~12–15 min | ~350k | ~$20 |
| `--runs 3` multi-run union | 3× base | 3× base | 3× base |
| **Budget mode** | ~base | — | **~20–25% of the equivalent full run** |

These are estimates, at Anthropic's published Opus rate; check [Anthropic pricing](https://www.anthropic.com/pricing) for current numbers. More reviewers, bigger files, more debate rounds and `deep` all cost more.

### 💸 Where the money actually goes (measured) — and Budget mode

One real full run was [audited on 2026-07-16](docs/analysis/2026-07-16-panel-token-split-audit.md). It cost **$162**. Its main session ran on Fable 5, so it does not compare directly with the Opus estimate above. Most of the money did not go to the reviewers:

| Cost driver | Share |
|---|---|
| **Main session** (157 turns, while its context grew from 270k to 630k tokens) | **69%** |
| Judge ran twice + post-judge verifier agent | 11% |
| All 4 reviewers, phases 3–7 | **7%** |
| Separate verification agents | 7% |
| HTML report | 4% |

So start a panel in a **fresh session**: that run began with 270k tokens of earlier work, and every turn paid for them again. Since v3.8 every mode also aims for at most 40 turns in the main session, without removing a review, a debate round or a check. No full run has been audited since then.

**Budget mode** is estimated at **~$25–40 for a review that costs ~$160 at full protocol**. You have to ask for it, because the savings are not free: Sonnet reviewers surface fewer subtle findings than Opus, there is one debate round instead of up to three, and one checking pass replaces three. Those extra passes have caught real defects in this project's own history, including a serious finding the judge had made up. Use it for changes that are routine but not trivial, and the full panel when a mistake is expensive.

<details>
<summary>Every phrase that starts budget mode</summary>

- **Slash command**: `/roundtable:agent-review-panel budget <target>`
- **Named phrases**: "budget review", "budget mode", "budget panel", "cheap review", "economy review", "low-cost panel", "affordable review", "token-efficient review", "frugal review", "lite panel"
- **A cost limit on any panel request**: "review panel on this, but keep the token cost down", "multi-agent review without burning tokens", "don't spend too much". It confirms in one line and goes on; say "full panel" to override.
</details>

## Known Limitations

- **Same base model.** All reviewers are Claude instances; unanimous agreement may reflect shared model biases. The correlated-bias warning flags this but cannot eliminate it.
- **No runtime analysis.** The panel reviews static code and documents. It cannot evaluate runtime behavior, production data patterns, or performance under load.
- **Token cost.** A panel costs more than a single reviewer; the figures are under [Cost & Performance](#cost--performance).
- **Temporal reasoning.** Despite explicit checks, temporal scope verification (e.g., "excludes Christmas" with multi-year data) remains the hardest class of bug for panels to catch reliably.
- **Privacy & network.** Reviewed content is subject to Claude Code's data-handling policy. The plugin itself sends no telemetry and writes its files only on your machine. But **every full run may search the web** when a serious finding rests on an outside fact, such as a product limit or a law (Phase 11), and `deep` searches more. There is no switch for the first; if you review private work, say in your request that nothing may be looked up, but that is only an instruction: no program blocks the search. The HTML report loads its styling and charts from public CDNs when you open it.
- **Output location.** All files are written to your Claude Code session's current working directory and overwrite any prior `review_panel_*` files there. Run one panel at a time per directory.

<img src="docs/readme/gavel.svg" width="100%" alt=""/>

## Reading the Report

Start with the Executive Summary, then the Action Items table (sorted P0 → P3). Open the process history (`review_panel_process.md`) only when you need to see *why* a finding got a particular ruling. If a finding looks wrong, check its evidence label first ([more](TROUBLESHOOTING.md#a-finding-looks-wrong-or-overstated)).

**Severity.** Every finding has one:

- **P0** — ship-blocker. Affects correctness, data integrity, or security. Must fix before merging/releasing. It must be a bug that exists now (`[EXISTING_DEFECT]`), not a risk of a plan (`[PLAN_RISK]`).
- **P1** — should fix soon. Real defect, real cost, but not a release-blocker.
- **P2** — nice to have. Stylistic, structural, or future-rot avoidance.
- **P3** — nit. Optional polish.

**Evidence.** Each finding also carries a label for how sure the panel is. The two you will meet most: `[VERIFIED]`, the citation matches the actual text, and `[CONSENSUS]`, three or more reviewers raised it independently.

<details>
<summary>All the evidence labels (12 rows)</summary>

| Label | Meaning |
|---|---|
| `[VERIFIED]` | Confirmed against source — line citation matches actual code/text |
| `[CONSENSUS]` | Three or more reviewers raised it independently |
| `[SINGLE-SOURCE]` | One reviewer raised it, no one refuted |
| `[DISPUTED]` | Reviewers split on whether it's a real issue |
| `[UNVERIFIED]` | Stated without a checkable citation; treat with care |
| `[WEB-VERIFIED]` / `[WEB-CONTRADICTED]` / `[WEB-INCONCLUSIVE]` | External fact confirmed / contradicted / unconfirmed by an authoritative web source |
| `[CMD_CONFIRMED]` / `[CMD_CONTRADICTED]` | Reviewer's `verification_command` (read-only grep/cat/head) was run and the result confirmed/contradicted the claim |
| `[LIVE-VERIFIED]` | Live-infrastructure/runtime-state claim backed by `describe`-class command output (`gcloud describe`, `bq show`, `kubectl get`, etc.) |
| `[STATIC-INFERENCE]` | Live-state claim inferred from source/config/deploy scripts only — capped at P1 |
| `[STATIC-INFERENCE-CONSENSUS]` | Multiple reviewers agreed off the *same* artifact lines — counts as one source, not independent verification |
| `[JUDGE-HALLUCINATED]` | The post-judge gate caught a finding the judge introduced that the panel never raised and ground-truth contradicted — heavily discount |
| `[COMPRESSED]` | Suffix on every action item when the pre-judge gate detected unrecoverable phase loss; the run is lower confidence — re-run for a full report |
</details>

<details>
<summary>What this page means by plugin, skill, reviewer, agent, panel and judge</summary>

| Term | Means |
|---|---|
| **plugin** | The marketplace package you install (`roundtable`) |
| **skill** | A shipped behavior loaded by Claude Code; this plugin bundles three (`agent-review-panel`, `plan-review-integrator`, `skill-portfolio-existence-review`) |
| **reviewer** | One persona in the panel (e.g. Clarity Editor, Devil's Advocate). 4–6 reviewers per run, 3 in budget mode |
| **agent / subagent** | The Claude Code launch mechanism used to spawn each reviewer in parallel — not a synonym for "reviewer" or "skill" |
| **panel** | The full set of reviewers participating in a single run |
| **judge** | The Phase 14 arbiter that ingests all reviewer + verification output and renders the final verdict |
</details>

## Features

The checks and safeguards behind the phases, for when you want to know what a run really does:

<details>
<summary>How reviewers are chosen, and what they are given</summary>

- 4–6 reviewers with distinct roles read in parallel, then debate across 1–3 rounds (budget mode: 3 reviewers, 1 round)
- Roles come from the content type (code, plan, docs, mixed, **subjective-quality deliverables**) and 10 technology signal groups (SQL/Data, Auth/Security, Infrastructure, ML/Statistics, API/Integration, Frontend, Cost, Pipeline, Repo/Data Hygiene, Skill/Docs Portability)
- A reviewer is always a role, never a stand-in for a real person you work with
- Each reviewer uses a different reasoning strategy (systematic enumeration, adversarial simulation, backward reasoning, etc.)
- Code findings must cite a line; plan and document reviews may raise broader risks
- **Codebase state check** — detects worktree/branch divergence to prevent false "missing code" findings
- **Tiered knowledge mining** (L0 index / L1 summary / L2 full) — scans index lines first, only reads full content for relevant items
</details>

<details>
<summary>How findings are checked (10 checks)</summary>

- **Claim verification** checks all reviewer citations against actual source code
- **Severity verification** reads the codebase to confirm P0/P1 findings before the judge sees them. External domain claims (product limits, regulatory jurisdiction, API behavior) are automatically web-searched and tagged `[WEB-VERIFIED]`, `[WEB-CONTRADICTED]`, or `[WEB-INCONCLUSIVE]`
- **Verification commands**: runs read-only grep/cat commands from reviewers to confirm or contradict claims
- **Defect classification**: findings labeled `[EXISTING_DEFECT]` or `[PLAN_RISK]` — P0 requires existing defect evidence
- **Live-State Claim Discipline**: findings asserting facts about *live infrastructure or runtime state* (deployed IAM, running crons, production env vars) must distinguish declarative config from imperative documentation from live `describe`-class output. Tagged `[LIVE-VERIFIED]` or `[STATIC-INFERENCE]` — the latter is capped at P1
- **Completeness audit**: post-debate agent re-reads source line-by-line for what everyone missed
- **Targeted verification**: each unresolved dispute gets a tiered (Light / Standard / Deep) verification agent matched to the claim type
- **Data Flow Trace** (code only, three tiers): a dedicated agent traces data through critical paths before reviewers begin, flagging composition/seam bugs
- **Post-judge verification gate**: re-verifies any P0/P1 the judge introduced (vs. raised by panel) against ground truth; hallucinated findings are demoted and the verdict score is recomputed
- **Explicit model, always**: every subagent launch passes `model:` explicitly to eliminate cross-run reasoning variance — `"opus"` everywhere in the full panel; `"sonnet"` reviewers/verifier + `"opus"` judge in budget mode
</details>

<details>
<summary>How it guards against reviewers simply agreeing (6 safeguards)</summary>

- Blind final scoring, private reflection, calibrated skepticism levels (20–60%)
- Sycophancy detection intervenes when >50% of position changes lack new evidence
- Anti-rhetoric assessment flags position changes driven by eloquence rather than evidence
- Judge confidence gating: low-confidence verdicts flag `⚠️ HUMAN REVIEW RECOMMENDED`
- Correlated-bias warning when all reviewers converge (unanimous agreement is the most dangerous failure mode)
- **Control-validation gate** (Assessment mode) — runs a degenerate *no-input* control through the same personas and drops any persona that can't score it clearly below the real deliverable; catches non-discriminating sycophancy that reviewer-agreement checks miss
</details>

<details>
<summary>What is on an issue card in the HTML report</summary>

Ten sections that open one by one: 📖 Narrative, 📄 Code Evidence, 👥 Raised by, 🔍 Verification Trail, 💬 Debate, ⚖️ Judge Ruling, 🛠️ Fix Recommendation, 🔗 Cross-references, 🏷️ Epistemic Tags, 📊 Prior Runs. You can link to a card (`report.html#issue-A1`), move around with the keyboard, filter by severity or label, and print it.
</details>

## Reviews with VoltAgent specialists

Optional. By default every reviewer is a general Claude agent told to play a role ("act as a Security Auditor"). If you have [VoltAgent's specialist agents](https://github.com/VoltAgent/awesome-claude-code-subagents) installed, the panel finds them by itself and gives each role to the matching one, whose own instructions were written for that job. A role without a match stays with a general agent. **Nobody has measured whether specialists find more than the default reviewers.**

```bash
claude plugin marketplace add VoltAgent/awesome-claude-code-subagents
claude plugin install voltagent-qa-sec@voltagent-subagents
```

`voltagent-qa-sec` backs the core code-review roles. Add `voltagent-lang`, `voltagent-data-ai`, `voltagent-infra` and others for what you review (10 families, 130+ agents). SQL then gets a database optimizer, Terraform an infrastructure engineer, React a frontend specialist. It takes effect in the next session.

## Bundled skills

The `roundtable` plugin ships **three skills** in one install, each started in plain words or with `/roundtable:<skill name>`:

| Skill | What it does | When to use |
|---|---|---|
| [`agent-review-panel`](skills/agent-review-panel/) | The panel described on this page | When you need a structured review of code, plans, docs, or configs |
| [`plan-review-integrator`](skills/plan-review-integrator/) | Marks each finding apply, defer or reject, edits your plan in place, and lists what became of each one | After a review of a plan, by this panel or any structured review with severity ratings |
| [`skill-portfolio-existence-review`](skills/skill-portfolio-existence-review/) | Keep / consolidate / kill / pivot verdict for each project in a set, with rivals checked on the web; or which repo each skill should live in | When you have more projects than you can maintain |

```
> /roundtable:plan-review-integrator review_panel_report.md docs/my_plan.md
```

<details>
<summary>Why is the plugin named <code>roundtable</code> and not <code>agent-review-panel</code>?</summary>

`roundtable` is a collective noun for the bundle. It also reads more naturally in slash-command form. `plan-review-integrator` was previously published as a standalone repo at `wan-huiyan/plan-review-integrator` — that repo is retired in favor of this bundle.
</details>

<img src="docs/readme/gavel.svg" width="100%" alt=""/>

## Surfaces & Requirements

The plugin needs Claude Code's `Agent` tool to start reviewers in parallel, and a local file system for its output.

| Works | Does not work |
|---|---|
| **CLI**: `claude` in your terminal | **claude.ai web chat** and the regular chat tabs of Claude Desktop |
| **VS Code** and **JetBrains** extensions | **Anthropic Messages API** called directly, without the Agent SDK |
| **Claude Desktop**, the [Code tab](https://code.claude.com/docs/en/desktop) | Codex |
| **Claude Agent SDK**: `options.plugins: [{ type: "local", path: "./agent-review-panel" }]` ([docs](https://code.claude.com/docs/en/agent-sdk/plugins)) | |

You need Claude Code v1.0 or newer, and a Claude **Pro / Max** subscription or API access (Opus is the reviewer model). Don't have Claude Code yet? Install it from [claude.ai/code](https://claude.ai/code).

### Marketplace install (recommended)

The commands are in [Quick Start](#quick-start). Claude Code reads the repo's `.claude-plugin/marketplace.json` and `.claude-plugin/plugin.json` and handles caching, versions and trigger phrases in one step; a [manual clone](#manual-clone) bypasses them.

<!-- release-check:marketplace-name-callout — load-bearing for scripts/release-check.sh; do not delete without updating both -->
> **Command format:** `@<marketplace-name>`, not `@<repo-name>`. The marketplace name is `agent-review-panel` (defined in `.claude-plugin/marketplace.json`); the plugin install name inside it is `roundtable`. Hence `roundtable@agent-review-panel`. If you installed under an older marketplace name, see [MIGRATION.md](MIGRATION.md).
<!-- /release-check:marketplace-name-callout -->

### Manual clone

<details>
<summary>For local development, forking, or air-gapped environments</summary>

**Do NOT clone into `~/.claude/skills/`** — that path shadows marketplace installs.

```bash
git clone https://github.com/wan-huiyan/agent-review-panel.git ~/projects/agent-review-panel-dev
claude --plugin-dir ~/projects/agent-review-panel-dev
```
</details>

### Cursor (untested by maintainers)

<details>
<summary>Community-contributed starting points — see <a href="#contributing">Contributing</a> if you want to help</summary>

Per-project rule:
```bash
mkdir -p .cursor/rules
# Create .cursor/rules/agent-review-panel.mdc with the content of SKILL.md
# Add frontmatter: alwaysApply: true
```

Manual global install (the folder that holds `SKILL.md` must sit directly under `~/.cursor/skills`):
```bash
git clone --depth 1 https://github.com/wan-huiyan/agent-review-panel.git /tmp/agent-review-panel
mkdir -p ~/.cursor/skills && cp -R /tmp/agent-review-panel/skills/agent-review-panel ~/.cursor/skills/agent-review-panel
```

The core pattern is straightforward — one subagent per reviewer in Phase 3, collect results, debate in Phase 5, verification and judge after. PRs welcome.
</details>

## Updating

New releases land on `main`; Claude Code does not auto-pull. From your terminal:

```bash
claude plugin marketplace update agent-review-panel
claude plugin update roundtable@agent-review-panel
```

(REPL form: `/plugin marketplace update agent-review-panel` then `/plugin update roundtable@agent-review-panel`.)

**Check it worked.** The installed version is the directory name under `~/.claude/plugins/cache/agent-review-panel/roundtable/`. Compare it with this repo's [`package.json`](package.json); GitHub releases may lag behind it. What changed is in [`CHANGELOG.md`](CHANGELOG.md).

<a id="migration"></a>
**Installed before v3.0**, or under an older marketplace handle (`@wan-huiyan-agent-review-panel`, `@plugin`, or the bare `@agent-review-panel`)? [MIGRATION.md](MIGRATION.md) has the clean-install recipe and a cleanup prompt you can paste into Claude Code.

## Troubleshooting

- [After install, slash command not recognized](TROUBLESHOOTING.md#after-install-roundtableagent-review-panel-is-not-recognized) — restart Claude Code first
- [No output files appeared](TROUBLESHOOTING.md#the-panel-ran-but-no-output-files-appeared) — they go to the session's cwd
- [Old version keeps loading](TROUBLESHOOTING.md#old-version-keeps-loading-after-claude-plugin-update) — a loose clone is shadowing the marketplace install
- [A finding looks wrong](TROUBLESHOOTING.md#a-finding-looks-wrong-or-overstated) — read its epistemic label first

The rest is in [TROUBLESHOOTING.md](TROUBLESHOOTING.md).

## Support

Bug reports, questions, and feedback: open a [GitHub issue](https://github.com/wan-huiyan/agent-review-panel/issues). When filing a bug for a failed or weird review, include the content type (code/plan/docs), approximate size, and (if you can) the `review_panel_report.md` and `review_panel_process.md` files — they make repro practical.

## Contributing

Contributions welcome. Especially useful:

- **Cursor adaptation** — adapting the Agent tool calls to Cursor's subagent mechanism
- **New domain checklists** — adding signal groups beyond the current 10
- **Benchmark cases** — real-world review scenarios for the eval suite

Open an issue to discuss before submitting large PRs.

<a id="tests"></a>
<details>
<summary>Dev setup and the 633 tests</summary>

```bash
git clone https://github.com/wan-huiyan/agent-review-panel.git ~/projects/agent-review-panel-dev
cd ~/projects/agent-review-panel-dev
npm test                            # all 633 tests; no dependencies, requires Node ≥18
bash scripts/release-check.sh       # pre-release doc-drift detector
```

```bash
npm run test:triggers       # trigger classification
npm run test:manifest       # manifest consistency + phase/opus enforcement
npm run test:eval-suite     # eval suite integrity
npm run test:report         # report structure validation
npm run test:behavioral     # behavioral assertion framework
npm run test:golden         # golden-file structural snapshots
```

The authoritative skill is `skills/agent-review-panel/SKILL.md`. Phase count, the explicit Opus model on every launch, the ten HTML-card sections and the marketplace-name callout above are enforced by `tests/manifest-consistency.test.mjs` and `scripts/release-check.sh`; both must stay green.
</details>

## Uninstalling

```bash
claude plugin uninstall roundtable@agent-review-panel
claude plugin marketplace remove agent-review-panel
```

(REPL form: `/plugin uninstall roundtable@agent-review-panel` and `/plugin marketplace remove agent-review-panel`.)

For a fully clean uninstall that removes cached state and any shadow clones, see [MIGRATION.md → Stale-state cleanup](MIGRATION.md#stale-state-cleanup-when-uninstall-isnt-enough). Manual-clone installs: `rm -rf ~/.claude/skills/agent-review-panel`.

<img src="docs/readme/gavel.svg" width="100%" alt=""/>

## Research foundations

The design borrows from [9 research papers and projects](docs/research-foundations.md) on multi-agent debate and evaluation quality. The cited papers validate multi-agent debate on reasoning benchmarks; this project has not independently benchmarked review quality.

<details>
<summary>Which paper led to which part</summary>

- **ChatEval (ICLR 2024)** → Phase 7 Blind Final — each reviewer commits a final verdict in writing before seeing peers' finals.
- **MachineSoM (ACL 2024)** → Phase 4 Private Reflection — `tf/ft/tt/ff` conformity tracking makes Phase 5 position flips detectable as signal.
- **Trust or Escalate (ICLR 2025 Oral)** → judge `Verdict Confidence: High|Medium|Low` field; low-confidence verdicts get `⚠️ HUMAN REVIEW RECOMMENDED`.
- **DMAD (ICLR 2025)** → distinct `reasoning_strategy` per persona injected into Phase 3 prompts.

**Papers and projects that informed the design** (without 1:1 architecture mapping): AutoGen (multi-agent orchestration patterns — note: AutoGen is a Microsoft research project, not a peer-reviewed paper), Du et al. (ICML 2024), DebateLLM, "Talk Isn't Always Cheap" (ICML 2025) for failure-mode analysis, CONSENSAGENT (ACL 2025) for sycophancy detection.
</details>

## Version history

See [CHANGELOG.md](CHANGELOG.md) for every version and [ROADMAP.md](ROADMAP.md) for a one-line summary of each, the deferred items and the research roadmap.

## License

[MIT](LICENSE) — Huiyan Wan. Reports you generate are yours; the HTML dashboard loads Tailwind, Chart.js, and Prism.js from CDN — all MIT-licensed.

## Acknowledgements

- Inspired by [MiroFish](https://github.com/666ghj/MiroFish) — influenced auto-persona detection and persona-matched verification agents
- Eval suite improved using [schliff](https://github.com/Zandereins/schliff)
- See [HOW_WE_BUILT_THIS.md](HOW_WE_BUILT_THIS.md) for the design journey

**External contributors** — thank you!

- [@okuuva](https://github.com/okuuva) — [#30](https://github.com/wan-huiyan/agent-review-panel/pull/30) restructured the plugin to the canonical nested skills layout for Claude Code ≥2.1.112 manifest validation
