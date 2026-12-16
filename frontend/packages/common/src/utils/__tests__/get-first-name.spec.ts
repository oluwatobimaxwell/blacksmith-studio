import { describe, expect, it } from 'vitest'
import { getFirstName } from '../get-first-name'

describe('getFirstName', () => {
  it('should return the first word of displayName', () => {
    expect(getFirstName('Tobi Sholanke', null)).toBe('Tobi')
  })

  it('should return the full displayName when single word', () => {
    expect(getFirstName('Tobi', null)).toBe('Tobi')
  })

  it('should fall back to email local-part when displayName is missing', () => {
    expect(getFirstName(null, 'jane@example.com')).toBe('jane')
    expect(getFirstName('', 'jane@example.com')).toBe('jane')
  })

  it('should return empty string when both inputs are missing', () => {
    expect(getFirstName(null, null)).toBe('')
    expect(getFirstName(undefined, undefined)).toBe('')
  })

  it('should return empty string when email has no local-part', () => {
    expect(getFirstName(null, '@example.com')).toBe('')
  })

  it('should not take a brand for a person', () => {
    expect(getFirstName('The Blacksmith', 'ada@example.com')).toBe('ada')
    expect(getFirstName('The Blacksmith')).toBe('')
  })
})
