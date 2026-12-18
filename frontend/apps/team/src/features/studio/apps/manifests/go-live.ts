import type { AppManifest } from '../types'

export const GO_LIVE_APP: AppManifest = {
  id: 'studio.go-live',
  group: { label: 'Go live', hint: 'The branch on an environment of its own', section: 'Ship', icon: 'globe' },
  shows: { in: ['session', 'task'] },
  adds: { tab: { builtIn: { page: 'preview' } } },
  needs: ['studio.infrastructures'],
  shortcut: 'mod+l',
}
