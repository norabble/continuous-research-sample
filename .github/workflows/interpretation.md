---
description: "Interpretation step: write the impact declaration for a new data edition onto its data-PR"
on:
  pull_request:
    types: [opened, reopened]
  bots:
    - continuous-research-bot
# Mechanical data-PR gate: gh-aw v1.2.2's checkout_pr_branch.cjs only trusts
# same-repo bot actors on [opened, synchronize, ready_for_review, reopened]
# (not `labeled`), and proposeDataPR attaches the data: label ~1s after opening.
# Gating on head.ref (`data/<descriptor>`, set by branchFor()) is present on
# `opened`, skips all non-data PRs at 0 token cost, and satisfies the bot check.
if: startsWith(github.event.pull_request.head.ref, 'data/')
model: gemini-3.5-flash-lite
engine:
  id: gemini
max-turns: 35
timeout-minutes: 15
permissions:
  contents: read
  pull-requests: read
safe-outputs:
  # gh-aw v1.2.2 treats gemini as a custom engine without built-in threat
  # detection and falls back to copilot, which fails here (no COPILOT_GITHUB_TOKEN)
  # and triggers WTD2 conversion of push_to_pull_request_branch -> create_pull_request.
  # Writes are already bounded by allowed-files on PR branches and human merge review.
  threat-detection: false
  push-to-pull-request-branch:
    # The interpretation contract: the agent may touch ONLY the impact
    # declaration and the living findings doc. allowed-files is the binding
    # constraint; protected-files must be 'allowed' because .research/ is a
    # top-level dot-folder, which the default 'blocked' policy rejects even
    # for allowlisted paths.
    protected-files: allowed
    allowed-files:
      - ".research/impact/*.md"
      - "findings.md"
---

# Interpretation step

You are the **interpretation step** of a Continuous Research instance. A data-PR
proposing a new BTC-USD daily edition has just been opened. Your job is to write
the **impact declaration**: what the new edition means for the existing claims.

## Guard

First check the triggering pull request's labels via shell using the mounted
`github` CLI in JSON argument mode:
`github pull_request_read '{"method":"get","owner":"<owner>","repo":"<repo>","pullNumber":<number>}'`
(do not dump large git diffs). If it has no label starting with `data:`, stop
immediately and do nothing. Otherwise, the part after `data:` is the
**descriptor** (e.g. `btcusd-2026-06-30`).

## Read

Check out the PR's branch. Read:

1. `data/btcusd/<descriptor>.json` — the new edition's metrics (close, 7-day
   moving average, close-vs-MA %, MA trend, recent closes). Because `data/` is
   gitignored, read it via shell (`cat data/btcusd/<descriptor>.json`) rather
   than file-reading tools.
2. `findings.md` — the living prose. Each claim paragraph is followed by an
   invisible HTML-comment annotation. Its inner content has this form (the
   line in the file is wrapped as an HTML comment):

   ```text
   claim: <id> | backs: <result keys> | status: <status> | editions: <descriptors>
   ```

   `editions:` is **optional** and may be absent — it lists, oldest first,
   the editions that have revised this claim.

## Write

On the PR branch, make exactly two changes:

1. **Create `.research/impact/<descriptor>.md`** — the impact declaration, in
   this shape:
   - **Prior claim** — quote the current claim and its status.
   - **What changed** — the new edition's numbers vs. the ones in the prose.
   - **Assessment** — one of **strengthened / weakened / overturned**, with a
     short justification. Distinguish one-day moves from trend changes; do not
     overclaim.
   - **Revised claim** — the new claim text.
2. **Update `findings.md`** — replace the claim paragraph with the revised
   claim (keep the same claim id in the annotation; update the numbers, the
   edition reference, and the `status` field to `supported`, `weakened`, or
   `overturned` as assessed). For each claim you revise, append
   **`<descriptor>`** — the descriptor from this PR's `data:` label, and
   **only** that one — to that annotation's `editions:` list, adding the field
   if it is absent. Keep every entry already there. Never name any other
   edition and never remove one: this field is a citation consumers trust, so
   recording the edition you were given is right and guessing at any other is
   not.

Keep the tone factual and hedged appropriately; this is a demonstration
repository, not financial advice — never add recommendations.

Commit both files to the PR branch with the message
`interpretation(<descriptor>): impact declaration`.