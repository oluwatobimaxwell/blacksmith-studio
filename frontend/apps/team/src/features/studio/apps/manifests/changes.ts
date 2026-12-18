import { BuiltInAppEnum } from '@blacksmith/api'
import type { AppManifest } from '../types'

export const CHANGES_APP: AppManifest = {
  id: BuiltInAppEnum.STUDIO_CHANGES,
  group: { label: 'Changes', hint: 'Everything the work changed', section: 'Work', icon: 'file-diff' },
  shows: { in: ['session', 'task'] },
  adds: { tab: { builtIn: { page: 'changes' } } },
  shortcut: 'mod+d',
}
