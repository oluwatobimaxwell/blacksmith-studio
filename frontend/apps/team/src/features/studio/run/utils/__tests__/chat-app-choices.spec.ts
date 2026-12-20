import { describe, expect, it } from 'vitest'
import { installed, uploaded } from '@/pages/apps/utils/__tests__/fixtures'
import { chatAppChoices } from '../chat-app-choices'

describe('chatAppChoices', () => {
  it("should offer the workspace's own active apps the chat does not work on yet", () => {
    const own = uploaded('acme.roadmap')
    const other = { ...uploaded('acme.notes'), is_own: false }

    expect(chatAppChoices([installed('tickets'), own, other], [])).toEqual([{ id: own.app_id, name: 'Roadmap' }])
  })

  it('should leave out an app the chat already works on, and one switched off', () => {
    const taken = uploaded('acme.roadmap')
    const off = uploaded('acme.plans', 'suspended')

    expect(chatAppChoices([taken, off], [{ id: taken.app_id, name: 'Roadmap' }])).toEqual([])
  })
})
