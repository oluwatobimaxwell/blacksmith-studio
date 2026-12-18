import type { AppManifest } from '../types'

export const INFRASTRUCTURES_APP: AppManifest = {
  id: 'studio.infrastructures',
  group: {
    label: 'Infrastructures',
    hint: 'Where the project runs: its environments, deploys and servers',
    section: 'Ship',
    icon: 'server',
  },
  shows: { in: ['chat', 'session'] },
  adds: { tab: { builtIn: { page: 'infrastructures' } } },
}
