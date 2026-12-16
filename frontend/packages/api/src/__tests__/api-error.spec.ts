import { describe, expect, it } from 'vitest'
import { parseApiError } from '../api-error'

describe('parseApiError', () => {
  it('should not hand a page of HTML to a person as the message', () => {
    const parsed = parseApiError('<!DOCTYPE html><html><title>Page not found</title></html>')

    expect(parsed.message).toBe('An unexpected error occurred.')
  })

  it('should keep a plain sentence the server sent', () => {
    expect(parseApiError('Try again in a minute.').message).toBe('Try again in a minute.')
  })
})
