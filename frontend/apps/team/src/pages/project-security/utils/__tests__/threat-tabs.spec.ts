import { describe, expect, it } from 'vitest'
import type { ThreatView } from '@/features/security'
import { threatTabs } from '../threat-tabs'

const VIEWS: ThreatView[] = [
  { tab: 'open', label: 'To fix', to: '/s', meta: '7', isActive: true },
  { tab: 'fixed', label: 'Fixed', to: '/s?tab=fixed', meta: '4', isActive: false },
]

describe('threatTabs', () => {
  it('should put the lists with their counts first and the map last', () => {
    expect(threatTabs(VIEWS, '/s?tab=map', false)).toEqual({
      tabs: [
        { label: 'To fix 7', href: '/s' },
        { label: 'Fixed 4', href: '/s?tab=fixed' },
        { label: 'Map', href: '/s?tab=map' },
      ],
      active: '/s',
    })
  })

  it('should mark the map while it is shown', () => {
    expect(threatTabs(VIEWS, '/s?tab=map', true).active).toBe('/s?tab=map')
  })
})
