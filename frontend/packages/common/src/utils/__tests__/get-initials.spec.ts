import { describe, expect, it } from 'vitest'
import { getInitials } from '../get-initials'

describe('getInitials', () => {
  it('should use first letter of first + last name when displayName is two words', () => {
    expect(getInitials('Tobi Sholanke', null)).toBe('TS')
  })

  it('should use first letter of single-word displayName', () => {
    expect(getInitials('Tobi', null)).toBe('T')
  })

  it('should fall back to email local-part when displayName is empty', () => {
    expect(getInitials('', 'jane@example.com')).toBe('J')
    expect(getInitials(null, 'jane@example.com')).toBe('J')
  })

  it('should return U when both inputs are missing', () => {
    expect(getInitials(null, null)).toBe('U')
    expect(getInitials(undefined, undefined)).toBe('U')
  })

  it('should uppercase lowercase input', () => {
    expect(getInitials('alex doe', null)).toBe('AD')
    expect(getInitials(null, 'alex@example.com')).toBe('A')
  })

  it('should return U when displayName is only whitespace', () => {
    expect(getInitials('   ', null)).toBe('U')
  })
})
