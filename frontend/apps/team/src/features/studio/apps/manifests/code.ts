import { BuiltInAppEnum } from '@blacksmith/api'
import type { AppManifest } from '../types'

export const CODE_APP: AppManifest = {
  id: BuiltInAppEnum.STUDIO_CODE,
  group: { label: 'Code', hint: 'The branch, file by file', section: 'Work', icon: 'code' },
  shows: { in: ['chat', 'session', 'task'] },
  adds: { tab: { builtIn: { page: 'code', keepsLoaded: true } } },
  shortcut: 'mod+e',
}
