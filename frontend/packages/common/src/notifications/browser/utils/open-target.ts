import { resolveTarget } from '../../resolve-target'

/** Opens a notification's `action_url`: in this app through its router, in a new tab when it is the other app's. */
export function openTarget(actionUrl: string, navigate: (to: string) => void): void {
  if (!actionUrl) return
  const target = resolveTarget(actionUrl)
  if (target.kind === 'internal') navigate(target.to)
  else window.open(target.href, '_blank', 'noopener')
}
