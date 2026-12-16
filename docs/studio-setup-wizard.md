# Blacksmith Studio: installation and setup wizard

**Status:** steps 1–5 committed (9654b2a75, 2e4630413); step 7 built (2026-12-04): `infra/self-host/` (compose, Caddyfile, `install.sh`, `upgrade.sh`, `backup.sh`, the web image) and the Release workflow, tried as a local stack; a fresh server and publishing the images are still to do. Step 8 planned · **Builds on:** `docs/self-hosting.md` (the package, `InstanceSettings`), `docs/dedicated-instance.md`
(usage mode, instance apps, `/api/instance/`)

Anyone can run Blacksmith Studio (the team app and the backend) on their own server for free. The owner installs it with
one command, then opens it in a browser, where a setup wizard checks that everything it needs is there, asks for what
only the owner can give, shows the whole setup to confirm, and finishes the installation. Until then the instance shows
nothing but the wizard.

## Decisions

- **Two halves: the installer checks the machine, the wizard checks the running instance.** `install.sh` can only see
  the host: Docker, memory, disk, ports, the domain. Everything else (database, queues, storage, sandboxes, keys) can
  only be checked from inside the running stack, so the wizard does it, and shows the result in words a non-specialist
  can act on.
- **One set of checks, three readers.** Each check is a class in one registry (`InstanceChecks`). The wizard's
  checklist, the admin's **Instance health** page after setup, and `manage.py check_instance` (which the installer runs
  before printing the address) all read it, so they can never disagree.
- **Each check says what it found, what it means and how to fix it.** Result: `passed`, `warning` or `failed`, a short
  finding, and a fix in plain words (the command to run, the variable to set). Checks are **required** (the instance
  cannot work without it) or **recommended** (a feature is off without it). Setup cannot finish while a required check
  fails. A warning can be accepted.
- **Claiming the instance needs the setup code.** A fresh instance on a public address could be claimed by whoever
  opens it first. Once the instance is up, the installer runs `manage.py setup_code`, which saves only the code's hash,
  and prints the code with the address. The wizard asks for it on its first page. If it is lost, running
  `manage.py setup_code` again prints a new one.
- **Settings the wizard collects go in the database; the environment still wins.** As in `docs/self-hosting.md`: one
  `InstanceSettings` row, secrets encrypted with the instance key, read only through `utils/instance.py`. A value set
  in the environment is shown in the wizard as "set by the server" and cannot be changed there.
- **Every step saves as it goes; setup can stop and resume.** Progress is kept on the server, so closing the tab, a
  restart or a failed check loses nothing. A step can be revisited until setup finishes.
- **Confirm, then finish.** The last step lists everything: each check's result, each setting (secrets masked), what is
  on and what is off. **Finish setup** re-runs the required checks, marks the instance set up, closes the setup
  endpoints, creates the first workspace and signs the owner in.
- **After setup, the same steps live in Instance settings.** The admin can change the AI key, GitHub App, email or site
  address later, from the same forms with the same tests.
- **An instance is set up the way ours runs.** The same services, each the owner's own account:
  - **AI: DeepSeek.** One DeepSeek key runs chat, planning and the teammates' coding (Claude Code in the sandbox, through
    the model gate to DeepSeek's Anthropic-compatible endpoint, as `MODEL_GATE_UPSTREAM` does today). Anthropic and
    OpenAI are optional.
  - **Email: SMTP, preset for Amazon SES** (`email-smtp.<region>.amazonaws.com`, port 587, TLS), with any other SMTP
    server allowed. Required: invitations and password resets are sent by email.
  - **File storage: an S3-compatible bucket** (Amazon S3, Cloudflare R2, Contabo, a MinIO they run), as ours. Uploads
    go straight from the browser through signed links, so the bucket's CORS must allow the instance's address.
  - **Sign-in: Firebase**, a Firebase project of their own, as ours. The web app reads the Firebase web config from
    `/api/instance/` at start rather than at build time, so one published image serves every instance.
  - **Errors: Sentry**, optional.
  - **Billing off.** Usage mode: usage recorded, nothing limited, nothing sold.
- **Studio's words, not Experience's.** The wizard and the installer name the product Blacksmith Studio. No apprentice
  framing.

## Install (the machine)

```bash
curl -fsSL https://get.theblacksmith.studio | bash
```

`install.sh` checks the host and stops with a plain reason if a requirement is missing:

| Check | Required |
|---|---|
| Linux, x86-64 or ARM64 | Yes |
| Docker Engine 24+ and Compose 2.20+ | Yes (offers to install on Ubuntu and Debian) |
| 4 vCPU, 8 GB memory, 25 GB free disk | Yes (the minimum is measured on the test install) |
| Ports 80 and 443 free | Yes, when a domain is given |
| The domain resolves to this server | Warning only: HTTPS starts once it does |
| gVisor (`runsc`) | Warning only: sandboxes run without it |

Then it:

1. Asks for the domain (optional: without one, the instance runs on plain HTTP at the server's address, and says so on
   every page).
2. Asks for the database: Studio's own PostgreSQL with pgvector on this server (the default, the compose `database`
   profile), or the owner's own PostgreSQL 15+ by connection URL (asked hidden, or `--database-url` /
   `BLACKSMITH_DATABASE_URL`), and whether it is behind PgBouncer in transaction mode. The database is the installer's
   question, not the wizard's: the wizard keeps its progress in the database, so the backend must reach it first.
3. Writes `/opt/blacksmith-studio/.env` with generated values: the Django secret key, the field-encryption key, the
   database password and `DATABASE_URL` (or the owner's URL), the launcher token, and the site address from the domain.
   An `.env` from before the choice existed gets the bundled database's lines added.
4. Pulls the `stable` images. With the owner's database, it checks it in the backend image before anything starts
   (`check_instance --only database`, then `vector_extension`, which also tries `CREATE EXTENSION vector` in a
   transaction it rolls back); a failure prints the finding and its fix, and removes the `.env` it wrote, so running it
   again asks again.
5. Starts the stack: the web app behind Caddy, backend, workers, beat, Redis, launcher, egress proxy, and Postgres when
   it is Studio's own. Storage and mail are the owner's own services, set in the wizard.
6. Waits for the backend, runs `manage.py check_instance --required`, and ends on a panel with the address and the
   setup code (only while the instance needs setup; `setup_code --bare`), or any check that failed with its fix.
   Docker's own output goes to `install.log` beside `.env`; a failed step shows its last lines.

## The wizard (the instance)

Shown at the instance's address while it is not set up. Every page shows the steps down the side with each one's state.

Every step has an info button beside its title that opens a guide: what to do, in numbered steps, with links to the
places to do it. A step that needs an outside account (Firebase, DeepSeek, Sentry) also shows a button to it. Steps
with known providers (storage, email) list them as radio rows that fill in the values they always take. Values are set
out in cards by what they are, and sign-in takes the pasted firebaseConfig to fill in the web app's fields.

### 1. Welcome

What Blacksmith Studio is, in two lines, and the setup code box. A wrong code is refused; the page says where to find
it, and how to print a new one.

### 2. System check

The checklist runs on arrival and on **Check again**. Grouped:

| Group | Checks | Kind |
|---|---|---|
| Server settings | Secret key is not the default; field-encryption key set; `DEBUG` off; the address the browser used matches `SITE_URL` and `TEAM_APP_URL` | Required |
| HTTPS | A valid certificate for the domain; plain HTTP is a warning on an install without a domain | Recommended |
| Database | Connects; PostgreSQL 15+; the `vector` extension is available; migrations are up to date | Required |
| Cache and queues | Redis answers; a worker answers on each queue (`default`, `codebase`); beat is running | Required |
| Sandboxes | The launcher answers with its token; Docker is reachable through it; the sandbox and scanner images are present; the egress proxy answers | Recommended: without them teammates cannot write code |
| Search | The embedding model is loaded | Recommended |
| Clock | The server's clock is within a minute of the database's | Recommended |

Each failed row opens to its fix. **Continue** is held until every required check passes. The services the owner
configures in the steps that follow (storage, sign-in, AI, email, GitHub) are checked in their own step, and every check
runs again at the end.

### 3. Site address

The addresses the instance answers on (the web app and the API), filled from the domain and the browser. The model gate's
address is not asked: its default works inside the stack.
Confirmed here because sign-in, GitHub's webhook and every email link are built from them.

### 4. File storage

Endpoint, region, bucket, access key and secret, with presets for Amazon S3, Cloudflare R2 and Contabo. **Test storage**
writes a file, reads it back through a signed link, deletes it, and asks the bucket, as a browser would, whether the
instance's address may upload. When it may not, the test sets the CORS rule itself, and shows the rule to paste only
when the storage refuses it. Some storage, such as Supabase's, allows every address and has no rules to set. Required.

### 5. Sign-in

The Firebase project: its web config (API key, auth domain, project id, app id) and a service account's JSON key, with
the steps to get both. Email and password sign-in is turned on in the project, and the instance's domain added to its
authorised domains; **Check sign-in** confirms both. Required.

### 6. Owner account

Name, email and password, created in the Firebase project and on the instance. This account is the instance admin and
the first workspace's owner; the wizard signs them in with it from here on.

### 7. AI provider

- **DeepSeek API key: required.** It runs chat, planning and the teammates' coding. Checked with one small call through
  each path (the chat API and the Anthropic-compatible endpoint the sandboxes use).
- **Anthropic API key: optional.** Runs the teammates' coding on Claude instead.
- **OpenAI API key: optional.** Turns on voice calls with teammates.

Usage is recorded per member and project (usage mode); nothing is limited or charged.

### 8. GitHub

Personal account or organisation, then GitHub's app manifest flow: GitHub creates the app with our permissions and
webhook address and hands back its id, key and webhook secret, which are saved. Ends on the app's install page to pick
the repositories. Skippable: without it projects cannot connect a repository, and the summary says so.

### 9. Email

SMTP host, port, user, password and from address, preset for Amazon SES (region picked, host and port filled), then
**Send a test email** to the owner. Required. The step says what SES needs first: a verified domain or address, and
production access out of the sandbox, or mail only reaches verified addresses.

### 10. Errors (optional)

A Sentry DSN, to report the instance's errors to the owner's Sentry. Skippable.

### 11. Workspace

Its name. Members are invited from inside, once setup is finished.

### 12. Review and finish

Everything on one page: the checklist's results, each setting (secrets shown as set or not set), and a plain line for
each feature that is off and why ("Repositories: GitHub is not connected"). **Finish setup** re-runs the required
checks; if one fails, it says which and stays. Otherwise the instance is set up and the owner lands in their workspace.

## What gets built

### Backend

1. **`InstanceChecks`** (`apps/instance/services/checks/`): one class per check, a registry, and a runner that returns
   each result with its group, kind, finding and fix. Checks that are slow (storage, the model call) have a timeout and
   never hang the page.
2. **`manage.py check_instance`** (`--required`, `--json`) and **`manage.py setup_code`**.
3. **`InstanceSettings`** and **`utils/instance.py`** (from `docs/self-hosting.md`), plus setup progress: the steps
   done, and `is_set_up`.
4. **Setup endpoints** under `/api/instance/setup/`, open only while the instance is not set up and only with the setup
   code: `checks`, `address`, `storage`, `sign-in`, `owner`, `ai`, `github/manifest` and its callback, `email`,
   `errors`, `workspace`, `review`, `finish`; each step with its test. After setup they answer 404, and the same actions move to the admin's
   `/api/instance/settings/`.
5. `/api/instance/` gains `is_set_up` and the Firebase web config, read by the app before anything else.
6. Firebase, storage, SMTP, Sentry and the AI keys are read through `utils/instance.py`, so the app starts with none of
   them set and picks each up once the wizard saves it, without a restart.

### Team app

- **`pages/setup`**: the wizard, one page per step, with the steps down the side. The router sends every address to it
  while `is_set_up` is false, and never after.
- Firebase starts from the config `/api/instance/` serves, not from build-time variables.
- **Instance settings** (admin only): the same step forms, and **Instance health**, the checklist live.

### Packaging

`infra/self-host/`: `docker-compose.yml` (no storage or mail server: both are the owner's services), `Caddyfile`,
`install.sh` (writes `.env`),
`upgrade.sh`, `backup.sh`; versioned images published on a tag. See `docs/self-hosting.md`.

## Before the wizard can be built

1. **Usage mode and instance apps** (`docs/dedicated-instance.md`): `BILLING_MODE=usage`, `INSTANCE_APPS=team`,
   `/api/instance/`. Today there is only `plan` and `credit`.
2. **Firebase configured at run time**: the backend starts without Firebase credentials and picks them up once saved;
   the web app reads its Firebase config from `/api/instance/`. Today both are fixed when the server starts or the app
   is built.
3. **Every reader of a provider key, Firebase, storage, the GitHub App, SMTP, Sentry and the site address moves onto
   `utils/instance.py`**, so a value saved by the wizard is the one used.

## Order

1. Usage mode, instance apps, `/api/instance/`.
2. `InstanceSettings`, `utils/instance.py`, and every reader moved onto it, Firebase and storage included.
3. `InstanceChecks`, `check_instance`, and the setup code.
4. The wizard: system check, address, storage, sign-in, owner, AI, workspace, review and finish.
5. The GitHub manifest flow, the email step and Sentry.
7. The self-host package and `install.sh`, tried end to end on a fresh server.
8. Instance settings and Instance health for the admin.

## Not in this

- Upgrading from the wizard (upgrades stay `upgrade.sh`).
- Sign-in without Firebase (a password adapter), or with Google, GitHub or OIDC.
- Previews (branch environments) on a self-hosted instance.
- More than one server.
- Importing from, or moving to, our cloud.

## Open

- The smallest server that runs a few sandboxes at once, measured on the test install.
- Where the installer and images are published: `get.theblacksmith.studio` and GitHub's registry.
