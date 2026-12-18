import { BuiltInAppEnum } from '@blacksmith/api'
import type { AppManifest } from '../types'

export const REVIEWS_APP: AppManifest = {
  id: BuiltInAppEnum.STUDIO_REVIEWS,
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
  needs: [BuiltInAppEnum.STUDIO_CHANGES],
  shortcut: 'mod+b',
}
