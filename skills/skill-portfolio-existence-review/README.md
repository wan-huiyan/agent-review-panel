# skill-portfolio-existence-review

Asks whether each project in a set should exist at all: skills, plugins, libraries, CLIs, dashboards,
side projects or product features. It checks rival tools on the web and makes you choose, per project:
**KEEP**, **CONSOLIDATE** (merge), **KILL** (stop) or **PIVOT** (change aim).

For someone, or a small team, with more projects than they can maintain.

It can also answer a smaller question, **which repo should each skill live in?**, with lists of what to add,
update or only link to in each repo ([steps](references/placement.md)).

It ships inside the `roundtable` plugin. Ask "which of these repos earn their keep", or type
`/roundtable:skill-portfolio-existence-review`.

```bash
claude plugin marketplace add wan-huiyan/agent-review-panel
claude plugin install roundtable@agent-review-panel
```

A run uses at most 9 agents. If it could not do something, such as check the web, the report says so at
the top. It recommends; it changes nothing.

## Why the web check is there: five verdicts it changed

On 23 December 2026 the author had their own public repos reviewed. One reviewer gave a first verdict;
a second reviewer then tried to break it, including by opening public pages. This was done by hand,
**not by a run of this skill**. These are the author's own repos. More than five verdicts changed; these
five are the ones where part of the reason is something you can open and check yourself.

| Project | First verdict | What the check of a public source showed | Verdict after | What happened |
|---|---|---|---|---|
| [session-handoff](https://github.com/wan-huiyan/session-handoff) (end a work session) | Invest more | [softaworks/agent-toolkit](https://github.com/softaworks/agent-toolkit/tree/3027f20/skills/session-handoff) (about 2,800 stars) already has a skill of the same name, with a scaffold, a secret scan and a staleness check. | Re-aim: publish a small core built on what that skill file does not do | [Cut to a short core](https://github.com/wan-huiyan/session-handoff#readme) that checks file paths and merged work, with an open comparison |
| [causal-impact-campaign](https://github.com/wan-huiyan/causal-impact-campaign) (measure a promotion) | Invest more; its p-value explanation was counted as a strength | The library's [own source](https://github.com/WillianFuks/tfcausalimpact/blob/99bd5fb866acb352daf1b58c17d8f711d0e1a9ec/causalimpact/inferences.py#L372-L408) takes the smaller tail and does not double it, so the value is not two-sided and can be 0. The skill said otherwise. | Re-aim: fix that first, then lead with data-preparation mistakes | [Version 2.5.0](https://github.com/wan-huiyan/causal-impact-campaign/blob/main/CHANGELOG.md) fixed it, and the README now leads with a data-preparation trap |
| [pixel-art](https://github.com/wan-huiyan/pixel-art) (animated banner for a README) | Merge into the README-writing skill, `pop-that-readme` | `pop-that-readme` itself [hands animated pixel scenes to pixel-art](https://github.com/wan-huiyan/cutify-this/blob/aebe9672bf0c4e62e694d5781a74a66004069a1a/plugins/pop-that-readme/skills/pop-that-readme/SKILL.md#L304-L306), so it does not cover the job. | Re-aim: keep the repo and lead with the GIF step | The README leads with the GIF step, and the [upstream licence notice](https://github.com/wan-huiyan/pixel-art/blob/main/LICENSE) it lacked was added |
| [birthday-card-pool](https://github.com/wan-huiyan/birthday-card-pool) (shared birthday card) | Retire | The rival, [GroupTogether](https://www.grouptogether.com/us/group-cards/birthday/), lets people sign without an account, so it wins there. Its page mentions no voting on gift ideas, which is what this skill adds. | Keep | The account requirement is now the first line, with a [read-only demo](https://wan-huiyan.github.io/birthday-card-pool/demo/) |
| [jira-fairy](https://github.com/wan-huiyan/jira-fairy) (drafts Jira updates) | Re-aim: lead with the warning about comments that clients can see | Atlassian's connector already describes that trap and offers an internal-note comment type. Atlassian's [meeting-notes skill](https://github.com/atlassian/atlassian-mcp-server/blob/1b4f2d5304589c9a562753850150843bb4fea2a5/skills/capture-tasks-from-meeting-notes/SKILL.md) already waits for confirmation before it creates tasks. | Keep, and do not re-aim | The README leads with the evidence table, and internal notes are read back after posting |

Other reasons counted too: the card project was already finished and licensed, visitor figures
that only the owner can see counted for pixel-art, and Jira updates built from merged pull requests
were something the rival skill did not cover. The verdicts are a reviewer's judgement, not measurements.

**How to repeat the checks** (results can change after that date):

| Source | How to read it | What it said on 23 December 2026, opened again on 24 December |
|---|---|---|
| softaworks `session-handoff` skill, commit `3027f20` | open the link above, then search its `SKILL.md` for "merged" | It checks secrets and staleness. The word "merged" does not appear. 2,807 stars on 24 December. |
| `tfcausalimpact`, commit `99bd5fb` | open the link above and read `compute_p_value` | `min(count above, count below) / (number of simulations + 1)`. |
| `pop-that-readme` skill, commit `aebe967` | open the link above | "For richer banners — animated pixel scenes — hand off to the `pixel-art` and `css-animated-svg-scenes` skills" |
| GroupTogether birthday cards page | open the link above | "Your group doesn't need an account to sign." US card $5.50, free with a gift collection of $20 or more. No voting on gift ideas mentioned. |
| Atlassian meeting-notes skill, commit `1b4f2d5` | `gh api "repos/atlassian/atlassian-mcp-server/contents/skills/capture-tasks-from-meeting-notes/SKILL.md?ref=1b4f2d5"` | "Do NOT create tasks until user confirms." |
| Atlassian connector, comment tool | connect it in Claude and read the description of `addOrEditJiraIssueComment` | A role-restricted comment stays customer-visible; use `jsmCommentType: "internalNote"`. |
