# Review benchmark results

Copy this to `RESULTS.md` after a run. Leave nothing filled in that was not measured.

- Date:
- Claude Code version:
- Model id (all arms):
- Runs per arm and document:
- Grader (person, or model id):
- Runs left out, and why:

## Scores

Paste the output of `node score.mjs <folder>` here.

## What this shows

State ties and losses plainly. Say whether debate (D against C) changed what was found, and at what cost.

## Limits

- Five short invented files and 25 planted faults: too few to separate small differences.
- The faults were written by the maker of the panel, with Claude, so a Claude reviewer may find them
  unusually easy or hard.
- Arm B is outside its design on the plan and the policy. Arm C is not a supported mode of the panel.
- Arm E is a council skill built to weigh decisions, not to review files.
