import { AppFiles } from '../../project/app-files.js'

/** What a change to the app's folder calls for: telling Studio of it again (`app`), or restarting its backend
 *  (`server`). */
export type AppChange = 'app' | 'server'

/** What the changed paths call for; `listChanged` when files came or went. A screen's change calls for nothing here:
 *  the dev server swaps it in place itself. Nor do the developer's own files. */
export function appChanges(paths: readonly string[], listChanged: boolean): Set<AppChange> {
  const changes = new Set<AppChange>(listChanged ? ['app'] : [])
  for (const path of paths) {
    if (!AppFiles.isAppPath(path)) continue
    if (path === 'manifest.json' || path.startsWith('skills/')) changes.add('app')
    else if (path.startsWith('server/')) changes.add('server')
  }
  return changes
}
