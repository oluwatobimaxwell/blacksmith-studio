import type { AppManifest } from '../types'

export const PREVIEWS_APP: AppManifest = {
  id: 'studio.previews',
  group: { label: 'Previews', hint: 'How it looks, to snip and note', section: 'Check', icon: 'monitor-smartphone' },
  shows: { in: ['session', 'task'] },
  adds: { tab: { builtIn: { page: 'design' } } },
  shortcut: 'mod+p',
}
