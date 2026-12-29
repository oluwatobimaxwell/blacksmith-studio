import { BuiltInAppEnum } from '@blacksmith/api'
import type { AppManifest } from '../types'

export const PREVIEWS_APP: AppManifest = {
  id: BuiltInAppEnum.STUDIO_PREVIEWS,
  group: { label: 'Previews', hint: 'How it looks, to snip and note', section: 'Check', icon: 'monitor-smartphone' },
  shows: { in: ['session', 'task'] },
  adds: { tab: { builtIn: { page: 'design', keepsLoaded: true } } },
  shortcut: 'mod+p',
}
