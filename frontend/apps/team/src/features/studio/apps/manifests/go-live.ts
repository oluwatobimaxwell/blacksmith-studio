import { BuiltInAppEnum } from '@blacksmith/api'
import type { AppManifest } from '../types'

export const GO_LIVE_APP: AppManifest = {
  id: BuiltInAppEnum.STUDIO_GO_LIVE,
  group: { label: 'Go live', hint: 'The branch on an environment of its own', section: 'Ship', icon: 'globe' },
  shows: { in: ['session', 'task'] },
  adds: { tab: { builtIn: { page: 'preview' } } },
  needs: [BuiltInAppEnum.STUDIO_INFRASTRUCTURES],
  shortcut: 'mod+l',
}
