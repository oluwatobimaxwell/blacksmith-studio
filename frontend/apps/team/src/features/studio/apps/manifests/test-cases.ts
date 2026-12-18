import type { AppManifest } from '../types'

export const TEST_CASES_APP: AppManifest = {
  id: 'studio.test-cases',
  group: { label: 'Test cases', hint: 'Cases to check before it ships', section: 'Check', icon: 'flask' },
  shows: { in: ['session', 'task'] },
  adds: { tab: { builtIn: { page: 'tests' } } },
  shortcut: 'mod+u',
}
