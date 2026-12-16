Blacksmith Studio is available in our cloud today. A self-hosted edition, free to use, will run on infrastructure you own. This guide sets out what it will require at launch, how installation works and what it takes to keep running.

## Requirements

- **A Linux machine**: a cloud server, a server in your office or your own computer, x86-64 or ARM64, with Docker 24 or newer and Docker Compose, 4 vCPU, 8 GB of memory and 25 GB of disk.
- **A DeepSeek API key.** DeepSeek runs chat, planning and the agents' coding. An Anthropic key is optional, if you prefer to run the coding on Claude.
- **A storage bucket.** Any S3-compatible service works: Amazon S3, Cloudflare R2, Contabo or your own MinIO.
- **A Firebase project** of your own, for sign-in.
- **Email over SMTP.** Amazon SES is preconfigured, and any other SMTP server works too.
- **GitHub**, either a personal account or an organisation.
- **A domain**, if you want HTTPS. Without one, the studio runs over HTTP.
- **Your own database**, if you prefer: PostgreSQL 15 or newer with pgvector. Otherwise the installer runs one on the server.

Every one of these accounts is in your name. You pay each provider directly, with no markup from us.

## Installation takes one command

```bash
curl -fsSL https://get.theblacksmith.studio | bash
```

The installer first checks your server and stops with a clear explanation if anything is missing. It asks for your domain, and whether to use the studio's own database or yours, which it checks before starting anything. It then generates its own secrets, starts every service, and prints the studio's address and a one-time setup code.

## A setup page completes the configuration

Open the address and enter the setup code. The setup page then takes you through each step in turn: the system check, your address, storage, sign-in, your account, the AI key, GitHub, email and your workspace. Progress is saved as you go, so you can stop and return at any point.

Each check reports what it found, what that means and how to fix it. Setup cannot be completed while a required check is failing, and the same checks remain available on a health page after setup.

<!-- figure:setup -->

## Operating it

- **Upgrades.** Releases are versioned, and upgrading takes one command.
- **Backups.** A backup script saves the database, when it is the studio's own, and the instance's settings. Uploads stay in your own bucket.
- **Privacy.** Nothing reports back to us: there is no telemetry and no licence check.

Thank you for taking the time to read.
