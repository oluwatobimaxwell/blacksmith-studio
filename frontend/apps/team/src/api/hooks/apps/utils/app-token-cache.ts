import type { AppToken } from '@blacksmith/api'

/** A token is asked for again this long before it runs out. */
const RENEW_BEFORE_MS = 60_000

/** Where a person's token for one app in one project is held. */
export const appTokenKey = (projectId: string, installationId: string) =>
  ['appToken', projectId, installationId] as const

/** How long a held token is still good to use: none once it is about to run out. */
export const appTokenFreshFor = (token: AppToken | undefined): number =>
  token ? Math.max(0, Date.parse(token.expires_at) - Date.now() - RENEW_BEFORE_MS) : 0
