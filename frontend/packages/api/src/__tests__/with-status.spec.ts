import { describe, expect, it } from 'vitest'
import { parseApiError } from '../api-error'
import { withStatus } from '../with-status'

describe('withStatus', () => {
  it('should put the status on a thrown body', () => {
    const error = withStatus({ detail: 'A personal workspace is just for you, so it has no members.' }, 403)

    expect((error as { status: number }).status).toBe(403)
  })

  it('should not turn the status into a field error', () => {
    const parsed = parseApiError(withStatus({ detail: 'Nope.' }, 403))

    expect(parsed.status).toBe(403)
    expect(parsed.fieldErrors).toEqual({})
    expect(parsed.message).toBe('Nope.')
  })

  it('should leave a body that already carries a status alone', () => {
    const error = withStatus({ status: 'pending' }, 400)

    expect((error as { status: string }).status).toBe('pending')
  })
})
