import { BuiltInAppEnum } from '@blacksmith/api'
import type { AppManifest } from '../types'

export const INFRASTRUCTURES_APP: AppManifest = {
  id: BuiltInAppEnum.STUDIO_INFRASTRUCTURES,
  group: {
    label: 'Infrastructures',
    hint: 'Where the project runs: its environments, deploys and servers',
    section: 'Ship',
    icon: 'server',
  },
  shows: { in: ['chat', 'session'] },
  adds: { tab: { builtIn: { page: 'infrastructures' } } },
}
