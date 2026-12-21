/** The headers Studio sends an app's backend, as Node gives them: in lower case. */
export const STUDIO_HEADERS = {
  token: 'x-studio-token',
  project: 'x-studio-project',
  person: 'x-studio-person',
  time: 'x-studio-time',
  signature: 'x-studio-signature',
} as const
