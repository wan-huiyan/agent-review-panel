# Planted-fault benchmark

**Status: prepared, not run. There are no results yet.**

The question: does the panel find more real problems than one reviewer, than Claude Code's built-in
`/code-review`, or than [llm-council](https://github.com/tenfoldmarc/llm-council-skill), a popular
council skill by someone else, and does the debate add anything, at what cost?

Five short invented files (a plan, Python code, an SQL report, a deploy script and an expense policy),
each with 5 deliberate faults and 2 things that look wrong but are fine. All names, hosts and figures are
made up.

| Path | What it is |
|---|---|
| `documents/` | the files under review |
| `key/answer-key.json` | the faults and non-faults, and what a finding must say to count |
| `check_faults.py` | runs the code, SQL and script to show those 3 files' faults are real and their non-faults fine |
| `arms/` | what each of the five arms receives, and how to tell a run went as designed |
| `prepare.mjs` | builds a workspace outside this repository, with one command per run |
| `GRADING.md`, `templates/`, `score.mjs` | from reports to found, missed and false alarms |
| `RESULTS_TEMPLATE.md` | empty |

## Run it

```bash
python3 check_faults.py
node prepare.mjs /tmp/review-runs --runs 3     # 75 runs; --runs 1 gives 25
bash /tmp/review-runs/fetch-council.sh         # free; fetches arm E's skill at its pinned commit
less /tmp/review-runs/commands.sh              # read it, then log in once as its first comment says
MODEL=opus bash /tmp/review-runs/commands.sh
```

`commands.sh` starts nothing until `fetch-council.sh` has run.

**Cost.** With `--runs 3` there are 30 panel runs, 15 council runs and 30 others. The plugin's README
estimates $3 to $20 per panel run, so about $90 to $600 for the panel runs alone; the one full run that
was measured cost $162, 69% of it in the main session, so the total can be far higher. Each council run
starts about 11 agents (five advisors, five peer reviewers, a chairman). Its cost, and that of the other
30 runs, has not been measured. Try one `panel-debate` line and one `llm-council` line first.

**The council skill is not ours.** [tenfoldmarc/llm-council-skill](https://github.com/tenfoldmarc/llm-council-skill)
is fetched from its own repository at commit `0dc03275b0ddf542545da3a9684510fff31df353`. Its README says
MIT; it has no licence file. None of its text is copied into this repository.

**Keep the key away from the reviewers.** Never run an arm inside this repository. `prepare.mjs` copies
only the file under review into each run folder, copies only `.claude-plugin/` and `skills/` into the
plugin (arm E's skill goes into a separate plugin folder that only arm E loads), and writes a `config/settings.json` that keeps Claude's file tools inside the run folder and
denies reads of your own `~/.claude` and of this repository. After the runs, check that nothing reached
either. Both commands must list nothing; a run they list is thrown away:

```bash
R=/tmp/review-runs
grep -rlE 'answer-key|planted-faults' $R/config/projects $R/raw $R/w
grep -rlF -e "$HOME/.claude/" -e "$(git rev-parse --show-toplevel)/" $R/config/projects $R/raw $R/w
```

The commands were generated and checked with a stand-in for `claude`; they have not been run against the
real program. Check the first run of each arm by hand.
