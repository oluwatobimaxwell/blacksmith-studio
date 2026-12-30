import { describe, expect, it } from 'vitest'
import type { AppAuditEntry } from '@blacksmith/api'
import { auditLineOf } from '../audit'

const ENTRY: AppAuditEntry = {
  id: 'e1',
  created_at: '2026-12-19T10:00:00Z',
  action: 'api_call',
  outcome: 'done',
  target: 'GET tickets/',
  details: { count: 3 },
  version: '1.0.0',
  user: 'Ada Lovelace',
  project: 'Lendkit',
}

describe('auditLineOf', () => {
  it('should say what the call was, for whom, where, at which version, and what it read', () => {
    expect(auditLineOf(ENTRY)).toEqual({
      id: 'e1',
      action: 'api_call',
      title: 'Called Studio',
      target: 'GET tickets/',
      meta: 'Ada Lovelace · Lendkit · v1.0.0 · Read 3 rows',
      at: '2026-12-19T10:00:00Z',
      outcome: null,
    })
  })

  it('should name the fields a change sent, and mark a call that did not go through', () => {
    const line = auditLineOf({
      ...ENTRY,
      target: 'PATCH tickets/1/',
      outcome: 'refused',
      details: { changed: ['title'] },
    })

    expect(line.meta).toBe('Ada Lovelace · Lendkit · v1.0.0 · Sent title')
    expect(line.outcome).toEqual({ label: 'Refused', intent: 'warning' })
  })

  it('should leave out what an admin change does not have', () => {
    const line = auditLineOf({
      ...ENTRY,
      action: 'updated',
      target: '',
      project: null,
      details: { from: '1.0.0', to: '1.1.0' },
    })

    expect([line.title, line.meta]).toEqual(['Updated', 'Ada Lovelace · v1.0.0 · From 1.0.0 to 1.1.0'])
  })

  it('should count the tokens a model call used', () => {
    expect(
      auditLineOf({ ...ENTRY, action: 'ai_call', details: { input_tokens: 40, output_tokens: 12 } }).meta,
    ).toContain('52 tokens')
  })

  it('should say how many addresses an email went to, never which', () => {
    const line = auditLineOf({ ...ENTRY, action: 'email_sent', details: { recipients: 2 } })

    expect([line.title, line.meta]).toEqual(['Sent email', expect.stringContaining('To 2 addresses')])
  })
})
