# Self-hosting Studio

Studio runs on one Linux server with Docker. The installer sets the server up; a setup page in the browser does the rest.

## What you need

| | |
|---|---|
| A server | Linux, x86-64 or ARM64, at least 4 vCPU, 8 GB of memory and 25 GB of disk |
| Docker | Engine 24 or newer, with Compose 2.20 or newer. The installer offers to install it. |
| A model key | DeepSeek, which Studio uses by default. Anthropic, OpenAI and xAI keys are optional. |
| A storage bucket | Any S3-compatible bucket: Amazon S3, Cloudflare R2, MinIO and others |
| A Firebase project (optional) | For Google and GitHub sign-in. Without one, Studio keeps its own accounts. |
| A GitHub account or organisation | Setup creates the GitHub App on it for you |
| Email (optional) | Any SMTP server, for invites and notifications |
| A domain (optional) | For HTTPS. Point it at the server before you install. |

Each agent run takes about 2 CPU and 4 GB of memory while it works, so a bigger server runs more at once.

## Install

```bash
curl -fsSL https://get.theblacksmith.studio | bash
```

The installer:

1. Checks the server's CPU, memory, disk and Docker.
2. Asks for a domain (or none, for plain HTTP at the server's address).
3. Asks for a database: Studio's own PostgreSQL, or a connection URL to yours. Your database needs the `vector` extension.
4. Writes `/opt/blacksmith-studio/.env` with generated secrets.
5. Starts Studio, then prints its address and a one-time setup code.

To run it without questions, pass the answers:

```bash
./install.sh --domain studio.example.com --yes
./install.sh --database-url 'postgres://…' --dir /srv/studio --yes
```

Run the installer again to start a stopped install. It keeps an existing `.env`.

## Set it up in the browser

Open the address the installer printed and enter the setup code. The setup page goes through each part and checks it before moving on:

| Step | What it sets |
|---|---|
| System check | Checks the database, Redis, the workers, the scheduler, the sandboxes, the clock and the secrets |
| Site address | The address people open Studio at |
| File storage | The bucket, its endpoint and region, and an access key |
| Sign-in | How people sign in: accounts kept on this Studio, or your Firebase project's web config and service account |
| Owner account | The first account, which owns the instance |
| AI provider | Your DeepSeek key, and any optional ones |
| GitHub | Creates the GitHub App on your account or organisation |
| Email | Your SMTP server and the sender address |
| Errors | A Sentry address, if you want error reports (optional) |
| Workspace | The team's first workspace |

Finish setup turns the instance on. Keys and passwords are stored encrypted, with the key in `.env`.

## Upgrade

```bash
cd /opt/blacksmith-studio
./backup.sh
./upgrade.sh            # the release named in .env, `stable` by default
./upgrade.sh v1.4.0     # or a release by name
```

The upgrade downloads the release's own files, pulls its images and restarts. Migrations run when the backend starts.

## Back up and restore

```bash
./backup.sh [folder]    # default: ./backups
```

This saves the database (when it is Studio's own) and `.env`. Keep `.env` safe: its encryption key opens every secret the setup page saved, and without it they cannot be read. Your own database and the files in your bucket are backed up where they live.

To restore, put `.env` back, start the database alone, and load the dump:

```bash
docker compose up -d postgres
gunzip -c database.sql.gz | docker compose exec -T postgres psql -U blacksmith blacksmith
docker compose up -d
```

## Settings in `.env`

The installer writes these. Change them, then run `docker compose up -d`.

| Setting | What it is |
|---|---|
| `BLACKSMITH_VERSION` | The release to run. `stable` by default. |
| `BLACKSMITH_IMAGES` | Where the images come from. |
| `SITE_URL`, `SITE_ADDRESS` | The instance's address, and what Caddy serves (the domain, or `:80`). |
| `DATABASE_URL`, `COMPOSE_PROFILES`, `POSTGRES_PASSWORD` | The database. `COMPOSE_PROFILES=database` runs Studio's own. |
| `DJANGO_SECRET_KEY`, `FIELD_ENCRYPTION_KEY` | Generated secrets. Never change the encryption key once setup has saved values. |
| `LAUNCHER_TOKEN`, `RENDERER_TOKEN` | Generated tokens between the backend and its services. |
| `SANDBOX_CPUS`, `SANDBOX_MEMORY_MB` | The limits for each agent sandbox. 2 CPU and 4096 MB by default. |
| `EGRESS_ALLOW` | The hosts sandboxes may reach, comma-separated. `*` (any) by default. |
| `SIGN_IN_METHOD` | `password` for accounts kept on this Studio, or `firebase`. Blank lets the setup page choose. |

A value set in `.env` wins over the same value saved on the setup page, so you can manage any setup value from the file instead.

## When something is wrong

- **The system check** on the setup page says what is failing and how to fix it.
- **Logs:** `docker compose logs -f backend` (or `worker`, `codebase`, `launcher`).
- **Status:** `docker compose ps` shows each container and its health.
