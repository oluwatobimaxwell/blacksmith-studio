import { AppFiles } from '../../project/app-files.js'

/** What a change to the app's folder calls for: telling Studio of it again (`app`), restarting its backend
 *  (`server`), or reloading its open tabs (`ui`). */
export type AppChange = 'app' | 'server' | 'ui'

/** What the changed paths call for; `listChanged` when files came or went. The developer's own files call for
 *  nothing. */
export function appChanges(paths: readonly string[], listChanged: boolean): Set<AppChange> {
  const changes = new Set<AppChange>(listChanged ? ['app'] : [])
  for (const path of paths) {
    if (path.split('/').some((part) => AppFiles.isLeftOut(part))) continue
    if (path === 'manifest.json' || path.startsWith('skills/')) changes.add('app')
    else if (path.startsWith('server/')) changes.add('server')
    else if (path.startsWith('ui/')) changes.add('ui')
  }
  return changes
}
