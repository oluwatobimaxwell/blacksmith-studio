import type { SavedSignIn } from './credentials.js'

/** A sign-in given in the environment, as Studio gives one to the CLI it runs in a chat's sandbox: it comes first,
 *  and nothing is saved. Null unless all four are set. `BLACKSMITH_STUDIO_URL` is also where `login` signs in. */
export function envSignIn(env: NodeJS.ProcessEnv = process.env): SavedSignIn | null {
  const { BLACKSMITH_STUDIO_URL, BLACKSMITH_APPS_KEY, BLACKSMITH_APPS_WORKSPACE_ID, BLACKSMITH_APPS_WORKSPACE_NAME } =
    env
  if (
    !BLACKSMITH_STUDIO_URL ||
    !BLACKSMITH_APPS_KEY ||
    !BLACKSMITH_APPS_WORKSPACE_ID ||
    !BLACKSMITH_APPS_WORKSPACE_NAME
  )
    return null
  return {
    server: BLACKSMITH_STUDIO_URL,
    key: BLACKSMITH_APPS_KEY,
    workspace: { id: BLACKSMITH_APPS_WORKSPACE_ID, name: BLACKSMITH_APPS_WORKSPACE_NAME },
  }
}
