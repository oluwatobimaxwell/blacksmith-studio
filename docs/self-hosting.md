# Self-hosting

**Status:** planned · **Builds on:** `docs/dedicated-instance.md` (usage mode, instance apps, `/api/instance/`,
packaging)

> **Superseded in part (2026-11-29):** an instance is set up the way ours runs, per `docs/studio-setup-wizard.md`:
> Firebase sign-in (the owner's project), DeepSeek for AI, SMTP preset for Amazon SES and required, an S3-compatible
> bucket of their own. Where this page says otherwise (password sign-in, email optional, the Anthropic or DeepSeek
> choice), the wizard spec wins.

Anyone can run Blacksmith Experience on their own server for free: one install command, then a setup wizard in the
browser. Teams that would rather not run servers pay for our cloud, shared or dedicated. A dedicated instance is this
same package, run by us.

## Decisions

- **One package, three uses.** Free self-hosted, dedicated instances we run, and our own cloud share the images and the
  settings. Self-hosted is a dedicated instance with sign-in without Firebase, the setup wizard and sandboxes on.
- **The team app only.** As in the dedicated instance: `INSTANCE_APPS=team`. No user app, admin app or website.
- **Usage mode, their keys.** `BILLING_MODE=usage` from the dedicated-instance spec: usage is recorded per member and
  project, nothing is limited and nothing is sold. The model gate and the backend call the provider with the key the
  wizard saved. No markup, no credits.
- **Sign-in without Firebase.** A password adapter in `@blacksmith/auth` beside the Firebase one, on the endpoints that
  already exist (`login`, `register`, `refresh`, `logout`, `forgot_password`, `reset_password`). An instance picks one
  with `AUTH_PROVIDER=password|firebase`, served by `/api/instance/`. Google and GitHub sign-in come later, through
  OIDC.
- **Settings the wizard writes live in the database.** Model key, GitHub App, SMTP and the site address go in one
  `InstanceSettings` row, with secrets encrypted with the instance's `SECRET_KEY`-derived key. Environment variables
  still win, so a dedicated instance can be set entirely by environment. One owner reads them: `utils/instance.py`.
- **GitHub App by manifest.** The wizard posts GitHub's app manifest with our permissions and webhook URL filled in;
  GitHub creates the app in their account or organisation and hands back its id, private key and webhook secret, which
  the wizard saves. Nobody copies a key by hand.
- **Sandboxes on, previews off.** The teammate's studio is the product, so sandboxes run on the same server through
  the host's Docker socket (the launcher, egress proxy and sandbox image ship in the package). gVisor is used when
  installed and is not required. Previews stay off until preview nodes exist.
- **Email is SMTP, or nothing.** Without SMTP, invitations show a link to copy and password reset is done by an admin.
- **HTTPS by Caddy.** One Caddy container serves the web app and proxies `/api`, the WebSocket and the model gate, with
  certificates from Let's Encrypt for the domain the installer was given. An install without a domain runs on HTTP and
  says so on every page.
- **Releases are versioned.** Images tagged `vX.Y.Z` and `stable`; migrations run when the backend starts. Upgrading is
  `docker compose pull && docker compose up -d`. Release notes say anything that needs doing by hand.
- **License: FSL-1.1-Apache-2.0.** Free to use, change and self-host; no offering it as a competing hosted service; each
  release becomes Apache 2.0 two years after it ships.
- **No phoning home.** No telemetry and no licence check in the free edition. The install count comes from image pulls.

## Install

```bash
curl -fsSL https://get.blacksmithexperience.com | bash
```

`install.sh` checks for Docker and Compose and for 4 vCPU and 8 GB of memory, asks for the domain (optional), writes
`/opt/blacksmith/.env` with generated secrets, starts the stack and prints the address. The same files are in the
repository for anyone who would rather read them first.

## Setup wizard

Planned in full in `docs/studio-setup-wizard.md`: the installer's host checks, the wizard's system checklist, its
steps, and the review before finishing. In short:

Shown at the address until it is finished; every step but the first can be skipped and done later from **Instance
settings**.

1. **Admin account:** name, email, password. The first account is the instance admin.
2. **AI provider:** Anthropic or DeepSeek, the key, checked with one small call.
3. **GitHub:** personal account or organisation, then the manifest flow; ends on the app's install page.
4. **Email:** SMTP host, port, user, password, from address; a test email.
5. **Workspace:** its name; then into the team app.

## What changes

### Backend

1. `InstanceSettings` (single row) and `utils/instance.py`: one reader for the provider key, GitHub App, SMTP, site
   address and `AUTH_PROVIDER`, environment first.
2. `/api/instance/` adds `auth_provider`, `is_set_up` and the wizard's progress.
3. Setup endpoints, open only while the instance is not set up and then to its admin: admin account, provider key and
   its check, GitHub manifest and its callback, SMTP and its test, finish.
4. Everything that reads the provider key, GitHub App or SMTP from settings reads through `utils/instance.py`.
5. Firebase is optional: the backend starts and signs in without Firebase credentials when `AUTH_PROVIDER=password`.

### Team app

- The password adapter, chosen from `/api/instance/`.
- The setup wizard pages, shown while `is_set_up` is false.
- **Instance settings** for the admin: the wizard's steps, editable, and the version running.

### Packaging

- `infra/self-host/`: `docker-compose.yml` (Caddy, web, backend, workers, beat, Postgres with pgvector behind PgBouncer, Redis, launcher,
  egress), `Caddyfile`, `install.sh` (writes `.env`), `upgrade.sh`, `backup.sh` (Postgres dump and uploads).
- The web image from the dedicated-instance spec, with Caddy in front.
- CI publishes versioned images on a tag.
- `docs/self-hosting-guide.md`: requirements, install, the wizard, upgrading, backup and restore, troubleshooting.

### Marketing site

- A **Self-host** page: what it is, the install command, what the cloud adds, a link to the guide and the repository.

## Editions

| | Self-hosted | Cloud | Dedicated |
|---|---|---|---|
| Price | Free | Plans and credits | Hosting plus margin |
| Servers | Theirs | Ours | Ours, theirs alone |
| AI keys | Theirs | Ours (credits) | Theirs or ours |
| Previews | No | Yes | Yes |
| Support | Community | Included | Included |

A paid self-hosted licence (SSO, audit log, support) comes later, if companies ask.

## Not in this

- Previews on a self-hosted instance.
- Google, GitHub or OIDC sign-in.
- More than one server, or Kubernetes.
- The user app, admin app or website on an instance.
- Moving a self-hosted instance onto our cloud, or back.

## Order

1. The dedicated-instance backend: usage mode, instance apps, `/api/instance/`.
2. The password adapter and Firebase made optional.
3. `InstanceSettings`, `utils/instance.py` and every reader moved onto it.
4. The setup wizard and the GitHub manifest flow.
5. The self-host package, `install.sh`, versioned images; a test install on a fresh server.
6. The guide, the license, the repository made public, the Self-host page.

## Open

- Whether the repository goes public whole, or the self-hosted package is published from a mirror without the admin
  console and marketing site.
- The smallest server that runs a few sandboxes at once; measured on the test install.
