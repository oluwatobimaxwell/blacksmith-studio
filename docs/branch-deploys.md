# Branch deploys: a feature environment on request

**Status:** built (phases 1–5) · **Builds on:** `docs/deploy-infrastructures.md` (the feature target, the runner) · **Replaces:** `docs/feature-environments.md`'s bought preview nodes: a branch runs on the feature target's infrastructure

Today a project has a feature target (its servers, settings and variables), but nothing deploys a branch to it. This
lets someone deploy a branch there on request, keeps it current while its pull request is open, and takes it down
when the pull request merges or closes.

## Decisions

- **On request, never on its own.** A branch gets its feature environment only when someone presses Deploy this
  branch, on its ticket's (or session's) Preview page in the studio. Opening a pull request deploys nothing.
- **Then it follows its branch.** Once a branch has a feature environment, each push to that branch deploys it again
  (trigger `push`). Pushes to a branch without one do nothing.
- **Who:** the owner of a ticket or a project session on the branch, or whoever manages the project
  (`BranchOwnership`). Everyone else sees it.
- **One record per branch.** `Environment(kind=feature, branch=…)`, made on its first deploy. Its label, and so its
  address and Compose project name, is `<project>-<4 hex>-<branch>-<4 hex>`, short enough for a service suffix: the
  branch shortened on a whole word, a little of a hash so two similar branches never meet.
- **Everything else is the feature target's:** its servers, its settings and overrides, its variables. No per-branch
  overrides for now.
- **Staging's data copied in.** On its first deploy a branch's volumes start as a copy of staging's, matched by
  volume name; then they are its own. Staging must hold test data only. Copying again is a choice on redeploy.
- **When the infrastructure cannot take it,** nothing starts and the Preview page says why in a sentence: no feature
  servers, a server offline, an old runner, not enough disk for staging's data, staging not deployed yet.
- **Taken down on merge or close.** When its pull request merges or closes, the runner removes its containers,
  networks, volumes and folder, and the record is marked taken down (`taken_down_at`). Its deploy history stays.
  Deploying the branch again later reopens it, with new empty data.
- **Take down by hand too.** For a branch with no pull request, or one done with early.
- **No cap.** The servers are the workspace's own.
- **An offline server** holds the take-down until it is back, as a move does today (`LeftEnvironment`).

## Backend

- `DeployTrigger.PUSH`.
- `FeatureEnvironments` (one owner): `deploy(project, branch, user)` makes or reopens the record and calls
  `EnvironmentDeploys`; `take_down(environment)` sends the runner a purge and marks it; `for_branch(project, branch)`.
- **Branch endpoints:** keyed on the branch, the reader's rights worked out by the server: `GET branches/?branch=`
  (may they deploy it) and `POST branches/deploy/` `{branch}`.
- **Labels:** `EnvironmentLabels.of(project, kind, branch)`, one entry point for every kind; `Environments.ensure` makes every record.
- **Push:** a `push_received` receiver in deployments redeploys a branch's live feature environment.
- **Merge or close:** the GitHub app sends a new `pull_request_closed` signal; a deployments receiver takes the
  branch's feature environment down.
- **Runner:** `environment_remove` gains `purge`: `docker compose down --volumes`, or the stack removed and its
  volumes after it, then its folder. A new version number; an older runner is refused take-down in a sentence asking
  to update it.
- **API:**
  - `GET branches/?branch=`: whether the reader may deploy it.
  - `POST branches/deploy/` `{branch}`: deploy it.
  - Take down (phase 3), under the same work.
  - The environment listing (`useEnvironments`) already lists each branch with its status and runtime.
- `TargetDeploys.refusal()` for a feature environment no longer refuses: its Deploy button becomes Deploy branch.
- Pushes go out as today: deploy events, and `environment` when a branch is taken down.

## Screen

- **Studio, Preview page** (ticket or session): the branch's status and address, Deploy this branch, Redeploy (with
  Copy staging's data again), Take down and the build log; a refusal in its own words. Others see it, read only.
- **Infrastructures, feature environment Overview:** its branches, each with its status, address and last deploy, from
  the same components.
- **Project dashboard, pull request rows:** a branch's status and Visit, linking to its Preview page.

## Phases

Each ships on its own and builds on the one before.

1. **Deploy a branch, empty data.** Built. `FeatureEnvironments` (deploy, for a branch), branch labels, the deploy
   endpoint `POST branches/deploy/` `{branch}` for the owner of work on it or a manager (`BranchOwnership`), and the
   refusals when the infrastructure cannot take it; a refused first deploy leaves no record. Done when a branch goes
   live at its own address from the API.
2. **Studio Preview page.** Built. `BranchEnvironment` in common takes a project and a branch and is the whole page:
   its card (status, link, Deploy this branch or Redeploy, a refusal), then its newest deploy's stages and build log,
   live over the websocket. `GET branches/?branch=` tells the reader whether they may deploy it. The studio's Preview
   page is that component under its heading. Done when the ticket's owner deploys from the studio and watches it go
   live.
3. **Lifecycle.** Built. `DeployTrigger.PUSH`: a push to a branch on the feature environment deploys it again (a
   Celery task off the push signal). Its pull request merging or closing takes it down (`pull_request_closed` from the
   GitHub app), and so does Take down on the card, after a confirmation. Taking down stops a running deploy, purges the
   branch from every server it ran on (runner 13: `down --volumes`, a stack's volumes, its folder) and marks it
   `taken_down_at`; it then serves nothing, and its next deploy opens it again with new data. A server offline gets
   the purge when it connects (`LeftEnvironment.purge`); one with an older runner refuses the take-down in a sentence.
   Done when merging removes the branch from the server.
4. **Staging's data.** Built. A branch's first deploy (and a reopened one) starts from a copy of staging's volumes; Redeploy
   offers Copy staging's data again, which replaces the branch's. Pushes never copy. Decided:
   - **Copied while staging runs.** Staging never stops; a database written to mid-copy can copy inconsistently,
     which test data can live with.
   - **A failed copy fails the deploy,** in a sentence, before anything starts.
   - **Where:** staging served from the same server as the branch deploys to (one server, volume to volume with a
     helper container), or from the manager of the same swarm (node to node over the encrypted overlay, the jobs
     service moves already use, `VolumeCopy`). Otherwise refused in a sentence; through object storage is later.
   - **Which volumes:** the branch's named volumes as its Compose file at that commit reads them, each from staging's
     of the same name (`<staging>_<volume>`). One staging does not have starts empty, said in the log; external and
     explicitly named volumes are shared, so never copied.
   - **Refusals:** staging not served, staging served elsewhere, a runner older than 14 (`COPIES_STAGING_DATA_FROM`),
     not enough disk on the server (checked before copying, on one server).
   - **Runner:** the deploy message carries `copy_from` (staging's label); a `copy` stage after the build and before
     the start, the branch's services stopped first when copying again.
   Built as `StagingData` (backend: where from, the refusals), `StagingDataCopy` with `StagingVolumes` and
   `VolumeCopy` (runner 14), `Deployment.copies_staging_data` for the Copy stage, and the Redeploy confirmation's
   Copy staging's data again. Done when a new branch opens with staging's records.
5. **Everywhere else.** Built. The feature environment's Overview in Infrastructures lists its branches (`FeatureBranches`: those up first, each with its status, address and last deploy), each opened in a drawer as `BranchEnvironment`; a dashboard pull request row's feature environment line links to its work's Preview page in the studio.

## Open

- Copying between unrelated servers, through object storage by a signed link.

## Out of scope

- Deploying every pull request on its own.
- Seed data, or copying from production.
- Per-branch variables or overrides.
- Taking a branch down after it goes idle.
- A comment on the pull request with its address.
- The teammate deploying a branch.
