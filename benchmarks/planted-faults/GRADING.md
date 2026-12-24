# Grading

One grader (a person, or a fresh model session) turns each run into one JSON file like
`templates/result.json`. The grader sees the file under review, `key/answer-key.json` for it and a
list of findings. **It does not see which arm produced them.**

## Steps

1. From each run's output (arms A and B: `result` in the JSON; arms C and D: `review_panel_report.md`;
   arm E: the chairman's verdict in `council-transcript-*.md`), copy every finding the reviewer asserts
   as a problem into a plain list: line, and what is wrong. Drop reviewer names, severity labels, banners
   and praise. For the panel, take the final report only, not findings the judge rejected. For the
   council, take the chairman's verdict only, not what single advisors or peer reviewers said.
2. Give the grader that list under a random label. Keep the label-to-run table yourself.
3. For each finding the grader sets `match`:
   - a fault id (`plan-F1`) when the finding meets that entry's `counts_if`. Naming the right line with
     the wrong reason does not count.
   - a non-fault id (`plan-N1`) when the finding says that thing is wrong. This is a false alarm.
   - `other-valid` when it is a real problem the key does not list. Check it against the file first.
   - `other-false` when it is wrong: a false alarm.
   One finding that states two problems becomes two entries.
4. Fill in `arm`, `document`, `run`, `cost_usd` (`total_cost_usd`), `minutes` (`duration_ms / 60000`),
   the model id, for arms C and D `debate_ran`, and for arm E `peer_review_ran`, from the checks in
   `arms/README.md`.
5. `node score.mjs <folder>`.

If many findings come out `other-valid`, the key is missing real problems: add them, say so in the
results, and grade every run again with the new key.
