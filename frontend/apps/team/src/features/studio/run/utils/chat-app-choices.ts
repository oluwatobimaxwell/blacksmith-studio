import type { AppInstallation, SessionApp } from '@blacksmith/api'

/** The apps a chat can be set to work on: the workspace's own, switched on, that it does not work on yet. */
export function chatAppChoices(
  installations: readonly AppInstallation[],
  chatApps: readonly SessionApp[],
): SessionApp[] {
  const taken = new Set(chatApps.map((each) => each.id))
  return installations
    .filter((each) => each.is_own && each.status === 'active' && !taken.has(each.app_id))
    .map((each) => ({ id: each.app_id, name: each.outside?.name || each.app }))
}
