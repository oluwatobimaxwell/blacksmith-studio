import { describe, expect, it } from 'vitest'
import { takeLegacyAttachments } from '../legacy-attachments'

describe('takeLegacyAttachments', () => {
  it("should carry over lists kept one key a list, taking those keys out and leaving a chat's draft", () => {
    localStorage.setItem('studio:c1:references', '[{"kind":"path","path":"a.ts"}]')
    localStorage.setItem('agent:plain-chat:p1:tickets', '[{"key":"t1"}]')
    localStorage.setItem('studio:c1:docs', '[]')
    localStorage.setItem('studio:c1', '"Half written"')

    expect(takeLegacyAttachments()).toEqual({
      'studio:c1:references': [{ kind: 'path', path: 'a.ts' }],
      'agent:plain-chat:p1:tickets': [{ key: 't1' }],
    })
    expect(localStorage.getItem('studio:c1:references')).toBeNull()
    expect(localStorage.getItem('studio:c1:docs')).toBeNull()
    expect(localStorage.getItem('studio:c1')).toBe('"Half written"')
    localStorage.clear()
  })

  it('should look for none once the attachments store has kept something', () => {
    localStorage.setItem('studio:attachments', '{"state":{"lists":{}},"version":1}')
    localStorage.setItem('studio:c9:logs', '[{"key":"l"}]')

    expect(takeLegacyAttachments()).toEqual({})
    expect(localStorage.getItem('studio:c9:logs')).toBe('[{"key":"l"}]')
    localStorage.clear()
  })
})
