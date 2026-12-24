# The five arms

Each arm reviews the same five files. Each run is a fresh session, in its own folder that holds only
the file under review, with an empty Claude Code config folder, the same model and the same effort.
The exact text each arm receives is in the `.txt` file named for it; `{FILE}` becomes the file name.

| Arm | What it is | Can it be run as designed? |
|---|---|---|
| A. `a-single-reviewer.txt` | One Claude reviewer, no other agents | Yes |
| B. `b-code-review.txt` | Claude Code's built-in `/code-review` | On the code, SQL and script files, yes. On the plan and the policy, **no**: it looks for bugs in code changes. Run it anyway and report those two separately. |
| C. `c-panel-no-debate.txt` | This panel, told to skip the debate | **No.** The panel has no switch that turns debate off, and its own check prefers to run the debate. The prompt asks it to skip; check that it did. |
| D. `d-panel-debate.txt` | This panel, full protocol | Yes |
| E. `e-llm-council.txt` | [llm-council](https://github.com/tenfoldmarc/llm-council-skill), someone else's skill: five advisors, an anonymous peer review, a chairman's verdict | Yes, but it is built to weigh a decision, not to list problems in a file. Its verdict has its own fixed headings. |

Differences that cannot be removed:

- Arm B takes no extra instructions, because everything after its flags is read as the target. It reports
  what the built-in command reports. It is the bundled `/code-review`, not the `code-review` plugin.
  `--include-nits --include-pre-existing` needs Claude Code 2.1.339 or later.
- Arms C and D may write report and state files into their folder. Arm E writes an HTML report and a
  transcript there. Arms A and B answer in the reply.
- Arm E's skill comes from its own repository, pinned to commit `0dc0327`. Its README says MIT; it has
  no licence file. None of its text is in this repository.
- No arm gets web search, so the panel's web check will say it could not check.

## How far the runs are cut off from your machine

The config folder is empty, so your own instructions, skills and memory are not loaded. Its
`settings.json` blocks file reads outside the run folder and denies `~/.claude` and this repository.
Two gaps remain: the rules do not fully cover shell commands (the allowed `git diff` and `git show` can
be pointed at other files), and settings an organisation manages for your machine still apply. The
search of the transcripts after the runs is the check.

## Did arms C, D and E run as designed?

In the run's folder:

```bash
find . -name 'reviewer_*_phase_5_round1.md' | wc -l    # arm C: 0      arm D: at least 1
find . -name 'reviewer_*_phase_3.md' | wc -l           # both: at least 4
grep -l "NO-DEBATE" $(find . -name 'review_panel_report.md')   # arm C: lists the report
```

A run that fails its line did not run as designed. Record what happened; do not count it for that arm.
If `find` shows no `phase_3` files either, the panel did not keep its state files: that run is also invalid.

For arm E:

```bash
find . -name 'council-transcript-*.md' | wc -l    # 1
```

Open that file. It must hold five advisor answers, five peer reviews and the chairman's verdict. If it
does, `peer_review_ran` is `true`. This is the model's own record of the run, not a log of it.
