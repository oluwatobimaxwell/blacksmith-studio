import type { SetupStepKey } from './setup-steps'

export interface GuideLink {
  label: string
  href: string
}

export interface StepGuide {
  title: string
  intro: string
  /** What to do, in order. */
  steps: string[]
  /** Where to go to do it, shown at the end of the guide. */
  links?: GuideLink[]
  /** The one place to go first, shown on the step itself. */
  action?: GuideLink
}

const FIREBASE_CONSOLE = { label: 'Open the Firebase console', href: 'https://console.firebase.google.com/' }
const DEEPSEEK_KEYS = { label: 'Get a DeepSeek key', href: 'https://platform.deepseek.com/api_keys' }
const SENTRY = { label: 'Open Sentry', href: 'https://sentry.io/' }

/** How to do each step, opened from the info button beside its title. */
export const STEP_GUIDES: Record<SetupStepKey, StepGuide> = {
  welcome: {
    title: 'Before you start',
    intro: 'Setup takes about fifteen minutes. Have these ready, or open them as you go.',
    steps: [
      'The setup code the installer printed.',
      'A domain pointed at this server.',
      'A storage bucket, a Firebase project, a DeepSeek key and a mail server. Each step shows where to get them.',
    ],
  },
  checks: {
    title: 'How the system check works',
    intro: 'Before asking you anything, Blacksmith Studio checks the server it runs on.',
    steps: [
      'Required checks must pass before you can go on. Recommended ones can wait.',
      'Open a check that did not pass to see what it found and the command that fixes it.',
      'Run the fix on the server, then press Check again.',
    ],
  },
  address: {
    title: 'How site addresses work',
    intro: 'Sign-in, the GitHub webhook and every link in an email are built from these two addresses.',
    steps: [
      'Point a domain at this server, for example studio.example.com for the web app and api.studio.example.com for the API.',
      'Use https. The installer sets up the certificates once the domain points here.',
      'Type each address in full, starting with https://.',
    ],
  },
  storage: {
    title: 'How to set up file storage',
    intro:
      'Uploads, paused agent boxes and backups are kept in a bucket. Any storage that speaks the S3 protocol works.',
    steps: [
      'Pick your storage provider on this page. The values it always takes are filled in for you.',
      'Make a bucket for Blacksmith Studio.',
      'Make an access key that can read and write that bucket, and paste the key and its secret.',
      'Press Save and test. It writes a file, reads it back and deletes it.',
      'If uploads are blocked, the test shows the CORS rule to add to the bucket.',
    ],
    links: [
      { label: 'Amazon S3 console', href: 'https://s3.console.aws.amazon.com/s3/home' },
      { label: 'Cloudflare R2 dashboard', href: 'https://dash.cloudflare.com/?to=/:account/r2' },
      { label: 'Contabo object storage', href: 'https://new.contabo.com/storage/object-storage' },
    ],
  },
  sign_in: {
    title: 'How to set up Firebase sign-in',
    intro: 'People sign in with a Firebase project of your own. It is free for most teams.',
    steps: [
      'Open the Firebase console and create a project, or pick one you have.',
      'In Project settings, under Your apps, add a web app. Copy the firebaseConfig it shows and paste it into the box on this page.',
      'Under Authentication, Sign-in method, turn on Email/Password. Turn on Google or GitHub too if you want them.',
      "Under Authentication, Settings, Authorised domains, add the web app's domain.",
      'In Project settings, Service accounts, press Generate new private key and paste the whole JSON file.',
    ],
    links: [
      FIREBASE_CONSOLE,
      { label: 'Firebase web setup guide', href: 'https://firebase.google.com/docs/web/setup' },
    ],
    action: FIREBASE_CONSOLE,
  },
  owner: {
    title: 'About the owner account',
    intro: 'The owner runs the instance and owns the first workspace.',
    steps: [
      'Use an email you can reach: password resets go there.',
      'You sign in with this account once setup is finished.',
      'You can invite more people from the workspace later.',
    ],
  },
  ai: {
    title: 'How to get AI keys',
    intro:
      'Blacksmith Studio runs on your own AI keys. Usage is recorded per member and project, and nothing is charged by us.',
    steps: [
      "A DeepSeek key is required. It runs chat, planning and the agents' coding.",
      'In the DeepSeek platform, top up your balance, then make an API key and paste it here.',
      'An Anthropic key is optional: agents then write code with Claude.',
      'An OpenAI key is optional: it turns on voice calls.',
    ],
    links: [
      DEEPSEEK_KEYS,
      { label: 'Anthropic API keys', href: 'https://console.anthropic.com/settings/keys' },
      { label: 'OpenAI API keys', href: 'https://platform.openai.com/api-keys' },
    ],
    action: DEEPSEEK_KEYS,
  },
  github: {
    title: 'How connecting GitHub works',
    intro: 'GitHub makes an App for this instance, with the permissions and webhook it needs already filled in.',
    steps: [
      'Pick where the App lives: your own account, or an organisation you own.',
      'Press Make the App on GitHub. GitHub asks you to confirm, then sends you back here.',
      'Install the App on the repositories Blacksmith Studio should work in.',
      'You can skip this step. Projects then cannot connect a repository until GitHub is connected.',
    ],
    links: [{ label: 'About GitHub Apps', href: 'https://docs.github.com/en/apps/overview' }],
  },
  email: {
    title: 'How to set up email',
    intro: 'Invitations, sign-in links and notices go out through a mail server of your own.',
    steps: [
      'Pick your mail provider on this page. For Amazon SES, pick its region and the server is filled in for you.',
      'With Amazon SES, verify your domain or the from address first.',
      'Ask SES for production access, or mail only reaches addresses you have verified.',
      'Make SMTP credentials in the SES console. They are not your AWS keys.',
      'Press Save and test. It sends you an email.',
    ],
    links: [
      { label: 'Amazon SES console', href: 'https://console.aws.amazon.com/ses/home' },
      { label: 'SES SMTP credentials', href: 'https://docs.aws.amazon.com/ses/latest/dg/smtp-credentials.html' },
    ],
  },
  errors: {
    title: 'How to send errors to Sentry',
    intro: "This step is optional. Without it, errors stay in the server's logs.",
    steps: [
      'In Sentry, make a project for the Django platform.',
      'Copy its DSN from Project settings, Client keys, and paste it here.',
    ],
    links: [SENTRY],
    action: SENTRY,
  },
  workspace: {
    title: 'About the workspace',
    intro: 'A workspace holds your projects and the people working on them.',
    steps: ["Usually your company or team's name.", 'You invite people from inside it once setup is finished.'],
  },
  review: {
    title: 'What Finish setup does',
    intro: 'Finish setup runs the required checks again.',
    steps: [
      'If a check fails, it says which, and you stay here to fix it.',
      'A step you skipped leaves its feature off, as this page lists.',
      'Otherwise you land in your new workspace, signed in as the owner.',
    ],
  },
}
