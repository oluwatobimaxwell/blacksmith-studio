# Pull request status, CI, and auto-merge

**Status:** design · **Scope:** a ticket's pull request, in the studio and at the end of the flow

A ticket shows its pull request's state and every CI check as they happen.
A project can choose to merge the pull request once the ticket's work is
finished, when it merges cleanly and every check has passed.

## 1. Status on the ticket (always on)

- **What shows:** the Overview tab's "On GitHub" section becomes a status
  block:
  - the pull request's state: open, draft, merged or closed;
  - whether it can merge: ready, conflicts, blocked, or behind the base
    branch. This comes from GitHub's `mergeable_state`;
  - each CI check: its name, its result (passed, failed, running or
    skipped), how long it took, and a link to its log on GitHub.
- **Where it comes from:** GitHub, through webhooks. The app already takes
  `pull_request`. It also takes `check_run`, `check_suite` and `status`.
- **Stored on the pull request record:** a snapshot of the checks for the
  head commit, plus the pull request's state and `mergeable_state`. The
  snapshot is written whenever a webhook arrives, and read again from
  GitHub when a push moves the head.
- **Sent to the page over realtime v2**, on the ticket's channel. Nothing
  polls.
- **Checks come from both of GitHub's sources.** A check that reports a
  status (the older API) is listed the same way as a check run.
- **GitHub App changes, which only the owner can make:**
  - read access to Checks and Commit statuses;
  - the `check_run`, `check_suite` and `status` events turned on;
  - installations accepting the new permissions.

## 2. Auto-merge (a project setting, off by default)

- **When it merges:** once the ticket's work is finished. That is when the
  owner accepts. When the project has no owner review and no QA, it is when
  the review passes. It never merges before the review and QA are done.
- **Only when all of these hold:**
  - the pull request is open;
  - `mergeable_state` is clean: no conflicts, and not blocked;
  - every check has passed or was skipped.
- **Still running:** it waits. The webhook for the last check to finish
  merges it.
- **Conflicts or a failed check:** it does not merge. It says why in the
  ticket's conversation, and the status block shows it. It tries again
  when a later push or check changes the answer.
- **Where it merges:** into the pull request's base branch.
- **How it merges:** the project chooses squash, merge or rebase. The
  default is squash, so each ticket lands as one commit.
- **Whose account merges:** the GitHub App's installation, not the
  owner's login. The App also needs Pull requests write permission.
- **GitHub's own auto-merge is not used.** It depends on the repository
  allowing it, and it merges as soon as GitHub's own requirements are met,
  which can be before our review and QA.
- **Merging is recorded** on the ticket's activity, like any other move in
  the flow.

## Out of scope

- Re-running failed checks from the studio.
- Updating a branch that is behind the base, or resolving conflicts
  automatically. The owner is told to do it.

## Build order

1. Check snapshot on the pull request record, the three webhooks, and the
   realtime message.
2. The status block on the Overview tab.
3. The project settings: auto-merge on or off, and the merge method.
4. Merging at the end of the flow, waiting on running checks, and saying
   why when it cannot.
