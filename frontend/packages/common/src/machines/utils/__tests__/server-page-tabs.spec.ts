import { describe, expect, it } from 'vitest'
import type { Machine } from '@blacksmith/api'
import { serverPageTab, serverPageTabs } from '../server-page-tabs'

const machine = (state: string) => ({ id: 'm', state, containers: [] }) as unknown as Machine

describe('serverPageTabs', () => {
  it('should offer every tab to a server that joined, and only its overview and settings to one waiting', () => {
    expect(serverPageTabs(machine('online')).map((tab) => tab.value)).toEqual([
      'overview',
      'containers',
      'disk',
      'settings',
    ])
    expect(serverPageTabs(machine('waiting')).map((tab) => tab.value)).toEqual(['overview', 'settings'])
  })

  it('should read the tab from the address, the overview for anything else', () => {
    expect(serverPageTab('disk')).toBe('disk')
    expect(serverPageTab('nonsense')).toBe('overview')
  })
})
