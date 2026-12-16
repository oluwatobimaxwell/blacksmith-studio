import type { Point } from '@/data/shared/point'

/** The installer's command, once the install address is live. */
export const INSTALL_COMMAND = 'curl -fsSL https://get.theblacksmith.studio | bash'
export const UPGRADE_COMMAND = 'docker compose pull && docker compose up -d'

/** Why running it yourself is safe, short enough for the home page. */
export const SELF_HOST_PROMISES: Point[] = [
  {
    title: 'Your keys, no markup',
    body: 'Use your own DeepSeek key, or Anthropic for the coding, and pay the provider directly.',
  },
  {
    title: 'Nothing phones home',
    body: 'No telemetry and no licence check. Code and data stay on your server and in your own accounts.',
  },
  { title: 'Source available', body: 'Free to use and change. Each release becomes Apache 2.0 after two years.' },
]

/** What a server needs, in a few words each, for the rail beside every page. */
export const RUNS_ON = ['Linux', 'Docker', '4 vCPU', '8 GB memory']

export interface Requirement extends Point {
  isOptional: boolean
}

export const REQUIREMENTS: Requirement[] = [
  {
    title: 'A Linux machine',
    body: 'A server in the cloud or your office, or your own computer: x86-64 or ARM64, Docker 24 or newer with Compose, 4 vCPU, 8 GB of memory and 25 GB of disk.',
    isOptional: false,
  },
  { title: 'A DeepSeek key', body: "It runs chat, planning and the agents' coding.", isOptional: false },
  {
    title: 'A storage bucket',
    body: 'Any S3-compatible bucket: Amazon S3, Cloudflare R2, Contabo, or MinIO of your own.',
    isOptional: false,
  },
  {
    title: 'A Firebase project',
    body: 'Your own, for signing in. The setup page shows where to find each setting.',
    isOptional: false,
  },
  {
    title: 'Email',
    body: 'Any SMTP server, with Amazon SES filled in for you. Invitations and password resets go by email.',
    isOptional: false,
  },
  {
    title: 'GitHub',
    body: 'An account or organisation. Setup creates the GitHub App for you, so no keys are copied by hand.',
    isOptional: false,
  },
  {
    title: 'A domain',
    body: 'For HTTPS, with certificates made for you. Without one, it runs on HTTP.',
    isOptional: true,
  },
  {
    title: 'Your own database',
    body: "PostgreSQL 15 or newer with pgvector, if you'd rather not run Studio's own on the server.",
    isOptional: true,
  },
  { title: 'An Anthropic key', body: "To run the agents' coding on Claude instead.", isOptional: true },
  { title: 'Sentry', body: "To send the instance's errors to your own Sentry.", isOptional: true },
]

/** What the installer does, once run on the server. */
export const INSTALL_STEPS: Point[] = [
  {
    title: 'Checks the server',
    body: "Docker, memory, disk and ports, then asks for your domain and whether to use Studio's own database or yours.",
  },
  { title: 'Writes its own secrets', body: 'Fresh keys and passwords in its settings, and a one-time setup code.' },
  {
    title: 'Starts everything',
    body: 'Pulls the stable release, starts it, and prints the address and the setup code.',
  },
]

/** The setup page a fresh install opens on, step by step. */
export const SETUP_STEPS: Point[] = [
  { title: 'Setup code', body: 'Only the person with the code the installer printed can claim the instance.' },
  { title: 'System check', body: 'The database, queues, sandboxes and the rest, each with its fix.' },
  { title: 'Address', body: 'Where the instance answers, for sign-in, GitHub and email links.' },
  { title: 'File storage', body: 'Your bucket, tested with a file written and read back.' },
  { title: 'Sign-in', body: 'Your Firebase project, checked before you go on.' },
  { title: 'Owner account', body: 'The first account, which runs the instance.' },
  { title: 'AI provider', body: 'Your DeepSeek key, checked with one small call.' },
  { title: 'GitHub', body: 'GitHub creates the app for you, then you pick the repositories.' },
  { title: 'Email', body: 'Your SMTP details, and a test email to you.' },
  { title: 'Errors', body: 'A Sentry address, if you want one.' },
  { title: 'Workspace', body: "Your team's workspace, named." },
  { title: 'Review and finish', body: 'Everything on one page, what is on and what is off, then into your workspace.' },
]

export const RUNNING_IT: Point[] = [
  {
    title: 'Upgrades in one command',
    body: 'Releases are versioned, and the database updates itself when the new version starts.',
  },
  {
    title: 'Backups you control',
    body: "One script saves the database, when it's Studio's own, and the instance's settings. Uploads stay in your bucket.",
  },
  {
    title: 'Settings and health',
    body: 'Change the AI key, GitHub, email or address later from the same forms, and see every check on a health page.',
  },
  {
    title: 'Source available',
    body: "Free to use, change and run for your team. You can't offer it as a competing hosted service. Each release becomes Apache 2.0 two years after it ships.",
  },
]
