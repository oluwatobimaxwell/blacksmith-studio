import type { AppManifest } from '../types'

export const REVIEWS_APP: AppManifest = {
  id: 'studio.reviews',
  group: {
    label: 'Reviews',
    hint: 'Comments on the code and notes on the design',
    section: 'Check',
    icon: 'message-square-code',
  },
  shows: { in: ['session', 'task'] },
  adds: {
    tab: { builtIn: { page: 'review' } },
    hiddenTabs: [
      {
        label: 'Code review',
        hint: 'The code review as it reads the change',
        icon: 'scan-search',
        builtIn: { page: 'reviewer' },
      },
    ],
  },
  needs: ['studio.changes'],
  shortcut: 'mod+b',
}
