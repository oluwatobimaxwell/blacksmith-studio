# Sandbox substrate: a small image, boxes that sleep instead of dying

**Status:** steps 2 to 5 built, uncommitted · **Substrate:** `backend/apps/sandboxes/`,
`backend/services/launcher/`, `backend/services/claude_code/`, `infra/egress/`,
`infra/self-host/` · **Related:** `docs/ephemeral-run-sandbox.md`,
`docs/agent-native-sandbox.md`, `docs/agent-sandbox-vm-migration.md`

Borrowed from Google's Agent Substrate (GKE, 2026): an agent's box is an
actor that is suspended at a safe point, its CPU and memory freed, its state
kept and later moved to object storage, and resumed where it was. We
take the model, not the product: it has to run on one self-hosted Docker
server as well as our cloud nodes.

## Today

- One `Sandbox` row per ticket or project session. The implementation and its
  review share it; a second attempt continues in the tree the first left.
- Idle for an hour (`IDLE_TTL_SECONDS`), or the oldest idle one when a node is
  full (`free_room`), it is **discarded**. The next use clones again and
  installs everything again.
- Every sandbox starts from one 2.8 GB image that carries a JDK, a warmed
  Gradle cache and two copies of Claude Code, whether the project needs them
  or not.

## Decisions

1. **One copy of a box, always.** A box is in exactly one place: on its
   server (running, or its volume while suspended) or in the bucket. Never
   both, and never a second copy on the same disk. The only overlap is the
   minutes an upload or download is in flight.
2. **The box's disk is a volume, not the container's layer.** Everything a run
   builds up lives on it: the checkout and its worktrees, uncommitted work,
   toolchains, installed dependencies. It is what gets archived, without the
   image underneath, which every server already has.
3. **A package manager's download cache is not part of the box.** Once
   dependencies are installed, npm's, yarn's and pip's caches are a second
   copy of `node_modules` or the venv: measured, a Django and React project
   had 351 MB installed and a 477 MB npm cache beside it. The sandbox points
   those caches into the container's own layer (`npm_config_cache`,
   `YARN_CACHE_FOLDER`, `PIP_CACHE_DIR` under `/tmp/cache`), never the volume,
   so they last one run and are neither kept nor archived. Caches that are
   the installed state itself stay on the volume: Gradle's and Maven's
   (a Spring project's 298 MB of dependencies live there and nowhere else),
   Go's module cache, Cargo's registry.
4. **Suspend removes the container, keeps the volume.** The idle pass and
   `free_room` remove the container instead of discarding the box: its CPU
   and memory are freed, and its layer goes with it, download caches and
   all. The volume stays where it is. Nothing is packed or copied. The row
   moves to `suspended`. A finished ticket's box is still discarded, volume
   included.
   **A kept box on an older image is restarted on the current one.** When an
   operation would reuse a box, the launcher says whether it runs an older
   image than its role's current one (by the role label, or by repository for
   a box from before the label). If so it is suspended and resumed at once:
   same volume and work, new agent. Without this a chat kept the agent it
   started with across deploys.
5. **Resume from the server is a new container on the same volume,** from
   the image every server already has, in about a second. From there it is a
   reused box as today: `git fetch` through the gate, a fresh grant. Same
   rule as now: it must hold the tree the caller asked for.
6. **Archive streams the volume to the bucket.** A box suspended for a while
   (`SUSPENDED_HOURS`, default 24), or the oldest when suspended boxes pass the
   server's cap (`SUSPENDED_GB`, default 20: 25 to 60 boxes of the 0.3 to
   0.8 GB measured), is archived: the launcher reads
   the volume as a stream, packs it (tar, zstd), encrypts it and uploads it
   as it goes, with no file written on the server. When the upload is
   confirmed it deletes the volume. The row moves to
   `archived`. Self-hosted: the owner's bucket from the setup wizard; with no
   bucket the cap deletes the oldest suspended box instead. Cloud: our bucket.
7. **Resume from the bucket streams it back.** Download, decrypt and unpack
   straight into a new volume, then start a container on it. The backend
   deletes the bucket copy once the box is running, so there is still one
   copy.
8. **The backend signs, the launcher carries.** The bucket's credentials stay
   in the backend. For each upload or download it gives the launcher a
   presigned URL for that one object, valid for ten minutes, and the launcher
   moves the bytes between its server and the bucket. No archive passes
   through the backend, and the sandbox never gets a URL or a key. Deleting an
   archive is the backend's own API call.
9. **One key per archive.** The backend makes it when it asks for the archive
   and keeps it in the row, sealed with the instance's key (`SecretBox`). The
   launcher never holds the instance's key; a leaked archive or URL opens one
   box at most. The key is forgotten when the box is deleted. A suspended
   box's volume on its server is not encrypted, as a running one's isn't.
10. **No secret in an archive.** Grants are per operation and revoked, the
   GitHub token is fetched per command, and the sidecar keeps the tools
   address under `HOME`, outside the volume. But git kept the gate's
   address, which carries a grant's token, in three places on the volume:
   `origin`, `FETCH_HEAD`, and the reflogs' "clone: from" line. So a box
   being put away points `origin` at `https://git-gate.invalid/closed`,
   deletes `FETCH_HEAD` and expires its reflogs before its container goes;
   resuming sets the gate again. Checked live: a suspended box's volume
   names no gate token anywhere, dependencies included.
11. **Retention.** An archive is deleted 30 days after last use, or when its
   ticket is closed or merged. After that the next use starts fresh.
12. **Small image, toolchains on demand.** The image keeps what every run
   needs (Python and the sidecar, Node, git, `gh`, PostgreSQL, the code
   graph's grammars) plus mise, which installs Java, Gradle, Maven, Go, Rust,
   Node and Python from their official sources, checksummed, at the versions
   a repository pins. The agent runs it itself, as `app`; nothing needs root.
   What it installs lands on the box's volume, so it is kept with the box.
13. **A shared toolchain cache, read-only to sandboxes.** So ten projects on a
   server download one JDK, not ten. Only the launcher writes it, from a
   short-lived container that runs `mise install` and nothing else, as
   `app`, with mise's plugin backends off and only well-known tools (Java,
   Node, Python, Go, Gradle, Maven) taken, since what lands there runs in
   every box. Boxes look there first. When a box starts or resumes, the
   backend asks it which of the repository's pins (and the image's
   defaults) are missing, and the launcher installs those; anything else the
   box installs into its own volume the first time it runs it. Later: what
   the agent installs itself is listed in the run's result, so the next run
   of that project asks for it.
14. **A project base.** A ticket's first box starts from the project's
    base (the default branch, its toolchains and dependencies) rather than
    empty. One per project, kept in the bucket, replaced when the default
    branch moved, at most daily.
15. **Memory stays out, for now.** Suspending keeps the disk; processes start
    again on resume. Saving memory too (`runsc checkpoint` under gVisor, or
    microVM snapshots per `docs/agent-sandbox-vm-migration.md`) is the step
    after, once disk suspension has proved itself.

## Measured (step 0, 2026-12-04)

In the real sandbox image, as `app`, through the egress proxy, 2 CPUs and
4 GB, on a slow link (about 0.24 MB/s): times are relative, sizes exact.

| Before real work | Time | The box's disk grows by |
|---|---|---|
| Clone a typical repository (1,561 commits) | 145 s | 11 MB |
| Django and React scaffold and install | 412 s | 351 MB installed, 477 MB npm cache |
| Spring scaffold, Gradle cache in the image | 11 s | 2 MB |
| Spring scaffold, empty Gradle cache | 629 s | 298 MB Gradle cache |
| JDK 21 alone | 677 s | 197 MB |

A fresh box spends minutes downloading before it works; a suspended one
resumes in a second with all of it. The warmed Gradle cache stays in the image
until the shared cache replaces it (step 4), or every new Spring box pays
the 629 s.

## Boundaries

- No root in a sandbox. A box's volume is never mounted into another box.
- A box belongs to one `Sandbox` row; the lease rules don't change.
- Resume from the server takes about a second; from the bucket, as long as
  the download. Either is far less than a fresh clone and install.
- A suspended box still uses its server's disk; the cap bounds it.
- The egress allowlist in our cloud gains the toolchain sources (Adoptium,
  Gradle's and Go's distribution hosts, nodejs.org, the Rust sources, GitHub
  release downloads). Self-hosted already allows any public host.

## Steps

0. **Measure.** For a few real projects: how long a fresh box takes to be
   ready, and how big its disk grows. That says what suspension is worth.
1. **Trim the images.** Ownership at copy time instead of `chown -R` (backend
   and sandbox, ~460 MB); one copy of Claude Code (~380 MB).
2. **Volume, suspend and resume.** Built 2026-12-04, uncommitted. An agent box
   works on its own volume at `/workspace` (`bsx-<row>-work`); download caches
   stay in the container layer (`/srv/.npm`, `HOME=/tmp`). `suspended` is in
   `SandboxState`. The reconciler suspends a box idle for an hour, and frees room
   by suspending; the next operation on the ticket or session resumes it (new
   container, same volume, fetch instead of clone, clone point kept). A
   suspended box unused for 24 hours is discarded, and volumes no row keeps are
   swept. The `SUSPENDED_GB` cap waits for step 3. Measured: resume creates the
   container in 0.18 s.
3. **Archive and retention.** Built 2026-12-04, uncommitted. The reconciler
   moves a box suspended past `SANDBOX_SUSPENDED_HOURS` (24), and the oldest
   while suspended boxes pass `SANDBOX_SUSPENDED_GB` (20), to the bucket
   through the `sandboxes.archive` task; with no bucket, it discards them. The
   launcher reads the volume through a container that is created and never
   started (Docker's archive API), packs it (zstd), seals it in 1 MiB
   AES-256-GCM frames with the box's own key, and PUTs 64 MiB parts to URLs
   the backend signed for a multipart upload; the backend completes it, then
   deletes the volume. Resume streams it back into a new volume (refused while
   one exists), then deletes the archive and its key. Archives unused for 30
   days are deleted, and so are a ticket's when its work is stopped. Measured
   on the dev bucket: 12 MB up in 4 s in three parts, back in 3 s, every byte,
   owner and link intact.
4. **mise and the shared toolchain cache.** Built 2026-12-04, uncommitted.
   The JDK and the Gradle warmup leave the image; mise comes in, with Java
   21 as the default where a repository pins none (`services/claude_code/
   mise.toml`). A box keeps mise's installs and Gradle's cache on its volume
   (`/workspace/.mise`, `/workspace/.gradle`). mise's download timeout is
   30 minutes, as a JDK is about 200 MB; the image empties `/tmp` after its
   root steps, since `HOME=/tmp` left root's caches there. Measured: Java 21
   installed into the shared volume once in 18 minutes on the slow link; a
   new box then ran `java` and `node` from it with nothing copied into its
   own volume. The launcher mounts the
   server's toolchains volume read-only at `/opt/toolchains` and installs
   into it on the backend's request. The shared sidecar runs a scaffold
   under `mise exec`, keeping its own Java and Gradle in a volume. Gradle's
   downloads are no longer warm in the image: a box's first Spring build
   fetches them, once per box (a shared read-only Gradle cache is later
   work).
5. **Project bases.** Built 2026-12-04, uncommitted. `ProjectBase`, one row
   per project: the default branch and commit it was built on, the archive's
   own key (sealed), its size, and when it was built and last asked for.
   Every fresh box asks for a build of its project's base, at most once a
   day (`sandboxes.build_project_base`); with no bucket, nothing is asked.
   The build is an ordinary leased box kept for nobody (kind `base`),
   started from the last base when there is one: if the default branch has
   not moved it stops there; otherwise it installs dependencies from the
   lockfiles it finds two folders deep (pnpm, yarn or npm; pip into
   `.venv`; the Gradle or Maven wrapper), one command per folder, each under
   the launcher's 10-minute exec limit and skipped if it fails, then
   uploads the volume to `bases/<project>/<sha>.tar.zst.sealed` and deletes
   the last base. A fresh box restores the base into its new volume,
   fetches, and checks out `origin/<default branch>` as it is now; when the
   base cannot be downloaded or checked out, the box clones as before.
   `node_modules/` and `.venv/` go in `.git/info/exclude`, so a commit never
   takes them. Archiving and bases share `ArchiveTransfer`. A base nobody
   started a box from in 30 days is deleted. An idle box kept for nobody
   (a base build, a scan) is now discarded instead of suspended, since
   nothing would resume it. Measured on `pets-transformer` (a Django and
   React project): the base is 621 MB packed (701 MB on disk, mostly its
   venv), up in 44 s and down in about 60 s; a fresh ticket box from it is
   ready in 69 s on `main` at the current head, dependencies installed and
   `git status` clean, where installing them took about 9.5 minutes.
   After review: archives and base builds run on their own `transfer`
   worker, one at a time, so their long waits on the launcher never take
   a teammate run's `codebase` slot (a worker in dev, staging, the stack
   and self-hosted). A base build first asks GitHub for the default
   branch's head and starts no box when the base is already there. The
   reconciler lists volumes by name for its orphan sweep, and measures
   them (Docker reads every file) only when boxes are suspended.
6. **Memory checkpoints**, investigated under gVisor.

After steps 1 and 4 the sandbox image is about 1.5 GB and a self-hosted
install's images about 3.9 GB, down from 2.8 GB and 5.4 GB.

## Open questions

- Is a 30-day retention right, or should it follow the workspace's plan?
- Should the owner see suspended boxes, and their storage, in the admin
  settings?
