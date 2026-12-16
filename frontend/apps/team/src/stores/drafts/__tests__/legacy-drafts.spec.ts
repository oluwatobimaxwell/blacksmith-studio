import { describe, expect, it } from 'vitest'
import { takeLegacyDrafts } from '../legacy-drafts'

describe('takeLegacyDrafts', () => {
  it("should carry over drafts kept one key a chat, taking those keys out and leaving the chat's other keys", () => {
    localStorage.setItem('studio:c1', '"Half written"')
    localStorage.setItem('studio:c2', '""')
    localStorage.setItem('studio:c1:references', '[]')

    expect(takeLegacyDrafts()).toEqual({ c1: 'Half written' })
    expect(localStorage.getItem('studio:c1')).toBeNull()
    expect(localStorage.getItem('studio:c1:references')).toBe('[]')
  })

  it('should look for none once the drafts store has kept something', () => {
    localStorage.setItem('studio:drafts', '{"state":{"drafts":{}},"version":1}')
    localStorage.setItem('studio:c9', '"Left alone"')

    expect(takeLegacyDrafts()).toEqual({})
    expect(localStorage.getItem('studio:c9')).toBe('"Left alone"')
    localStorage.clear()
  })
})
