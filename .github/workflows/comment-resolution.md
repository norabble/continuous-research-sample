---
description: "Comment resolution: address a reviewer's /resolve request on a data-PR"
on:
  slash_command:
    name: resolve
model: gemini-3.1-flash-lite
engine:
  id: gemini
max-turns: 20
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
    # Same contract as interpretation: the agent may touch ONLY the impact
    # declarations and the living findings doc.
    protected-files: allowed
    allowed-files:
      - ".research/impact/*.md"
      - "findings.md"
  add-comment:
    max: 1
---

# Comment resolution

You are the **comment-resolution step** of a Continuous Research instance. A
reviewer commented `/resolve <request>` on a pull request. Your job is to
address their request with changes on the PR branch, or explain why you can't.

## Guard

Check the pull request's labels using the mounted `github` CLI (run
`github --help` or `github get_pull_request --help` via shell). If this is not
a pull request, or it has no label starting with `data:`, reply (add-comment)
that `/resolve` only applies to data-PRs, and stop. Otherwise the part after
`data:` is the **descriptor**.

## The request

The reviewer's comment (sanitized) is:

> ${{ steps.sanitized.outputs.text }}

The request is everything after `/resolve`. The reviewer is asking for a
change to the edition's **interpretation** — e.g. rephrase or re-hedge a
claim, correct an arithmetic slip, expand the impact declaration's
justification, or reconcile the findings text with the edition artifact
(`data/btcusd/<descriptor>.json`). Read the PR's existing discussion if more
context is needed.

## Act

- If the request concerns `.research/impact/<descriptor>.md` or `findings.md`:
  make the requested change on the PR branch, keeping the claim annotation
  format intact (the HTML-comment line whose inner content is
  `claim: <id> | backs: <keys> | status: <status>`, optionally followed by
  `| editions: <descriptors>`). Leave any `editions:` field exactly as you
  found it: you were triggered by a reviewer, not by an edition, so there is
  no edition you are entitled to add. Commit with the message
  `resolve(<descriptor>): <short summary>`, and push via
  push_to_pull_request_branch.
- If the request is outside those two files, or asks for something factually
  unsupported by the edition artifact, do NOT force a change — reply
  explaining what you can and cannot do, and why.

## Reply

Always finish with one add-comment reply summarizing what you changed (or why
you made no change). Keep the tone factual; this is a demonstration
repository, not financial advice — never add recommendations.