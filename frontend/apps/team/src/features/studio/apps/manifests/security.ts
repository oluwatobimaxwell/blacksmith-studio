import type { AppManifest } from '../types'

export const SECURITY_APP: AppManifest = {
  id: 'studio.security',
  group: {
    label: 'Security',
    hint: 'What the scans found, to fix from this chat',
    section: 'Check',
    icon: 'shield-check',
  },
  shows: { in: ['chat', 'session'] },
  adds: { tab: { builtIn: { page: 'security' } } },
}
