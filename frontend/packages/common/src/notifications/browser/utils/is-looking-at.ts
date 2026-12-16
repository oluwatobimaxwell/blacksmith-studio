import { resolveTarget } from '../../resolve-target'

interface Args {
  isHidden: boolean
  /** The page this tab is on. */
  path: string
  /** Where the notification opens. */
  actionUrl: string
}

/** Whether this tab is already showing what the notification is about. */
export function isLookingAt({ isHidden, path, actionUrl }: Args): boolean {
  if (isHidden || !actionUrl) return false
  const target = resolveTarget(actionUrl)
  return target.kind === 'internal' && trimSlash(target.to.split(/[?#]/)[0] ?? '') === trimSlash(path)
}

function trimSlash(path: string): string {
  return path.replace(/\/+$/, '')
}
