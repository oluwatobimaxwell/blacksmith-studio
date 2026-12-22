import type { ProjectSession } from '@blacksmith/api'

/** The Studio apps a chat works on, none when the session came without them, as one read before apps were sent, or
 *  pushed without them, does. */
export function sessionApps(session: Pick<ProjectSession, 'apps'>): ProjectSession['apps'] {
  return session.apps ?? []
}
