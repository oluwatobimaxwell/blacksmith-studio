# Feature environments

**Status:** planned · **Builds on:** `docs/preview-environments.md` (`apps/previews/`, `backend/services/preview_host/`)

A ticket's branch runs on an environment of its own, made from the project's staging environment: same settings, a
copy of staging's database, the branch's code. It is taken down when the branch merges. Environments run on preview
nodes that a workspace buys from us, one machine per node, provisioned when it is paid for.

## Decisions

- **A node is a machine a workspace owns.** Bought from us at the provider's price plus our markup, created when the
  payment succeeds, removed when the subscription ends. Linking a customer's own machine comes later, on the same
  preview host.
- **Provider: Hetzner Cloud first, behind a provider adapter.** Servers are created by API in about a minute and
  billed hourly, so a cancelled node stops costing us that hour. Customer nodes live in a Hetzner project of their own,
  apart from our production. Contabo can be added later as a cheaper, slower size: monthly billing, setup fees, slower
  provisioning and oversold CPUs.
- **The preview host is unchanged in kind.** Each node runs one; the backend calls it with that node's URL and token
  instead of the single global pair. The node's firewall lets the host's API answer our backend only.
- **Staging per project.** A project manager picks the branch it deploys. It runs on the project's node.
- **Feature environments per ticket branch,** on the same node as staging: staging's variables and recipe, the
  branch's code, staging's database copied in.
- **Staging data is copied as is.** Staging must hold test data only: every feature environment has a shareable
  link, and the project settings say so where staging is set up.
- **Database copies by ZFS clone.** Each environment's Postgres data is a ZFS dataset on the node; a copy is a
  snapshot of staging's plus a clone, seconds at any size, paying only for what changes. `pg_dump` is the fallback.
  Redis starts empty.
- **Taken down on merge.** The pull request merging or closing, or the branch going, removes the environment and its
  clone. A nightly sweep removes any whose branch no longer exists.
- **Addresses per node.** Wildcard DNS `*.<node>.<PREVIEW_DOMAIN>` to the node's IP, made at provisioning. The backend
  obtains the node's wildcard certificate by DNS-01 and hands it to the node; no DNS credential ever sits on a node.
- **Abuse.** gVisor is the default runtime on every node, all outbound traffic goes through the node's egress proxy,
  caps and limits as today.
- **Price.** Each node size is the provider's price plus a markup set in the admin console: 30% to start, one
  percentage with a per-size override. Sizes show how many awake environments they hold.
- **Billing lifecycle.** Paid: provision. Resized: resize the server, prorated. Cancelled: runs to the period's end,
  then removed. Unpaid: environments held (paused page), the node deleted after the kept days, with emails before.

## Build order

1. **Nodes:** `PreviewNode` (workspace, size, provider ids, address, host token sealed, state), a provider adapter
   with Hetzner behind it, the node image (Docker, gVisor default, ZFS, preview host, egress), provisioning and removal,
   DNS and the certificate. Admins create nodes by hand. Today's preview node becomes a platform-owned row.
2. **Per-node host client:** environments belong to a node; every host call goes to that node.
3. **Staging:** one per project, from a chosen branch, deployed by its managers.
4. **Feature environments:** the clone endpoint on the host, deploy from the studio's Preview page, redeploy on push to
   the branch, teardown on merge and the nightly sweep.
5. **Buying nodes:** sizes in billing, checkout, resize, cancel, unpaid hold and removal.

## Open

- Whether to offer a Contabo size once Hetzner nodes work.
