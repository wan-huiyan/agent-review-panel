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

## Why the web check is there: two verdicts it changed

On 23 December 2026 the author had their own public repos reviewed. One reviewer gave a first verdict;
a second reviewer then tried to break it, including by opening the rival's public pages. This was done
by hand, **not by a run of this skill**. These are two of the verdicts that changed. The sources were
opened again the same day.

| Project | First verdict | What the check of a public source showed | Verdict after |
|---|---|---|---|
| [birthday-card-pool](https://github.com/wan-huiyan/birthday-card-pool) (shared birthday card) | Retire | The rival, [GroupTogether](https://www.grouptogether.com/us/group-cards/birthday/), lets people sign without an account, so it wins there. Its page mentions no voting on gift ideas, which is what this skill adds. | Keep |
| [jira-fairy](https://github.com/wan-huiyan/jira-fairy) (drafts Jira updates) | Re-aim: lead with the warning about comments that clients can see | Atlassian's connector already describes that trap and offers an internal-note comment type. Atlassian's [meeting-notes skill](https://github.com/atlassian/atlassian-mcp-server/blob/1b4f2d5304589c9a562753850150843bb4fea2a5/skills/capture-tasks-from-meeting-notes/SKILL.md) already waits for confirmation before it creates tasks. | Keep, and do not re-aim |

Other reasons counted too: the card project was already finished and licensed, and Jira updates built
from merged pull requests were something the rival skill did not cover. The first verdicts are the
reviewer's, not measurements.

**How to repeat the checks** (results can change after that date):

| Source | How to read it | What it said on 23 December 2026 |
|---|---|---|
| GroupTogether birthday cards page | open the link above | "Your group doesn't need an account to sign." US card $5.50, free with a gift collection of $20 or more. No voting on gift ideas mentioned. |
| Atlassian meeting-notes skill, commit `1b4f2d5` | `gh api repos/atlassian/atlassian-mcp-server/contents/skills/capture-tasks-from-meeting-notes/SKILL.md?ref=1b4f2d5` | "Do NOT create tasks until user confirms." |
| Atlassian connector, comment tool | connect it in Claude and read the description of `addOrEditJiraIssueComment` | A role-restricted comment stays customer-visible; use `jsmCommentType: "internalNote"`. |
