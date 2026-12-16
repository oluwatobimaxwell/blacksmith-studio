# The studio's code, from the sandbox

**Status:** built: the sync line, and the files and Changes from the sandbox · **Part of:** the task studio, [ephemeral run sandboxes](ephemeral-run-sandbox.md)

The studio's file tree and Changes list read GitHub: one API call per folder opened, per viewer, and only pushed work.
While a ticket's sandbox is running, they read the sandbox instead, and GitHub only when none is.

## Decisions

- **Hybrid.** A sandbox lasts a session, then is taken away. With one running, the sandbox answers; without one,
  GitHub does, as today. After a merge the branch is gone too, and the default branch answers.
- **Read on the worker.** Only the `codebase` queue reaches containers (the launcher). A Celery task reads the
  sandbox in one exec, keeps the result in Redis (`KeptJson`) and sends it on the project's channel (`task_live`,
  `branch_sync`). The page's endpoint answers from what was kept and asks for a fresh read when it is older than 30s.
- **Fetches through the git gate.** Git's own protocol, which GitHub's API limits do not count. The gate URL is passed
  to the command rather than set as `origin`, which the session is using.

## 1. The sync line (built)

Above the machine's line in the side panel: whether the sandbox and its branch on GitHub are in step, and Sync.

- `GET /tasks/<id>/branch/sync/`: files not committed, commits only on the machine, commits only on GitHub, and
  whether the machine is on the ticket's branch yet (a rebuilt one is not until a session carries the branch on).
- `POST` (the owner, or whoever manages the project): commit what is not committed as the teammate, push what GitHub
  lacks, fast-forward when GitHub has more. Refused while the teammate is replying, and when both have moved on:
  the teammate merges those.
- Read again after every reply and when a session ends (`TurnStep`).

## 2. Files and Changes from the sandbox (built)

- **One snapshot per read** (`TreeSnapshot`, one exec, no fetch, optional locks off): every file and its size, the
  base (where the tree left the default branch), the change since then (uncommitted work and new files included, cut
  into files by `PatchFiles` in GitHub's shape), each changed file's blob sha, and the bytes of each changed file, up
  to 1 MB. Kept by `SandboxCode` in the cache under a version of its own, so a page never mixes two reads.
- **Nothing asked of GitHub.** A file the change does not touch is as it is at the base, which the project's clone on
  this machine has: it is read from there (`CodebaseRevision`). Search runs on the clone at the base with the changed
  files laid over it (`CodebaseSearch.search_over`), scope `machine`. A clone fetched before the sandbox branched off
  does not have the base, and GitHub answers as before.
- **Read with the sync state** (`MachineReads`, task `read_machine`): after every reply, when a session ends, after a
  sync, and when a page finds it older than 30s, once however many pages ask. While the teammate writes, the tree
  alone is read 5s after an edit, once for a burst of edits. Each read is announced on `task_live`
  as `machine_code`, and the studio reads its files, the file open and the change again (`useCodeFromMachine`).
- **The same endpoints answer.** `branch/entries` lists folders from the snapshot; `branch/file` serves a file that
  differs from GitHub from it, and every other file from GitHub, where it is the same; `file-change` and
  `pr/files?machine=true` (the studio's Changes) give the snapshot's change. With no sandbox running, or none read
  yet, each answers from GitHub as before. The walkthrough still reads the pull request.
- **The Changes page asks from the start**, so a new ticket shows the teammate's work before its first push.

## Boundaries

- Mid-reply the tree trails the teammate by about 5s.
- A changed file over 1 MB is "too big to show"; no other copy has it as the sandbox does.
- Search over changed files uses Python's regular expressions, git grep's Perl ones elsewhere: a pattern only one
  of them reads is refused or read slightly differently.
