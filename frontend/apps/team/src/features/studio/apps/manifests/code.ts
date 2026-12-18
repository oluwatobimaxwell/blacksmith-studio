import type { AppManifest } from '../types'

export const CODE_APP: AppManifest = {
  id: 'studio.code',
  group: { label: 'Code', hint: 'The branch, file by file', section: 'Work', icon: 'code' },
  shows: { in: ['chat', 'session', 'task'] },
  adds: { tab: { builtIn: { page: 'code' } } },
  shortcut: 'mod+e',
}
