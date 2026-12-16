/** What each step that saves values is for, in a line under its title. */
export const VALUES_STEP_COPY = {
  address: 'The addresses people open Blacksmith Studio at. Links in emails and sign-in are built from them.',
  storage: 'Where uploads and backups are kept. Pick your provider, then add a bucket and a key for it.',
  sign_in: 'People sign in with a Firebase project of your own. Paste its web config and a service account key.',
  ai: 'Your own AI keys. A DeepSeek key is all you need to start.',
  email: 'Invitations and sign-in links are sent through your mail server. The test sends you an email.',
  errors: "Optional. Send this instance's errors to your own Sentry project.",
} satisfies Record<string, string>

/** The steps that save values. */
export type ValuesStepKey = keyof typeof VALUES_STEP_COPY
