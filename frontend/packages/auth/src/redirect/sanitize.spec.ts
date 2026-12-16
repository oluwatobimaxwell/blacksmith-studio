import { describe, expect, it } from 'vitest'
import { sanitizeRedirectPath } from './sanitize'

describe('sanitizeRedirectPath', () => {
  it('should accept a safe same-origin path', () => {
    expect(sanitizeRedirectPath('/dashboard')).toBe('/dashboard')
    expect(sanitizeRedirectPath('/posts/42?tab=comments')).toBe('/posts/42?tab=comments')
  })

  it('should reject empty / null / non-string input', () => {
    expect(sanitizeRedirectPath(null)).toBeUndefined()
    expect(sanitizeRedirectPath(undefined)).toBeUndefined()
    expect(sanitizeRedirectPath('')).toBeUndefined()
  })

  it('should reject paths without a leading slash', () => {
    expect(sanitizeRedirectPath('dashboard')).toBeUndefined()
    expect(sanitizeRedirectPath('https://evil.com')).toBeUndefined()
    expect(sanitizeRedirectPath('javascript:alert(1)')).toBeUndefined()
  })

  it('should reject protocol-relative URLs', () => {
    expect(sanitizeRedirectPath('//evil.com')).toBeUndefined()
    expect(sanitizeRedirectPath('//evil.com/path')).toBeUndefined()
  })

  it('should reject backslash variants', () => {
    expect(sanitizeRedirectPath('/\\evil.com')).toBeUndefined()
  })

  it('should reject paths containing whitespace', () => {
    expect(sanitizeRedirectPath('/foo bar')).toBeUndefined()
    expect(sanitizeRedirectPath('/foo\nbar')).toBeUndefined()
  })
})
