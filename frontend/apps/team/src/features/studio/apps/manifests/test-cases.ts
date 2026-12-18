import { BuiltInAppEnum } from '@blacksmith/api'
import type { AppManifest } from '../types'

export const TEST_CASES_APP: AppManifest = {
  id: BuiltInAppEnum.STUDIO_TEST_CASES,
  group: { label: 'Test cases', hint: 'Cases to check before it ships', section: 'Check', icon: 'flask' },
  shows: { in: ['session', 'task'] },
  adds: { tab: { builtIn: { page: 'tests' } } },
  shortcut: 'mod+u',
}
