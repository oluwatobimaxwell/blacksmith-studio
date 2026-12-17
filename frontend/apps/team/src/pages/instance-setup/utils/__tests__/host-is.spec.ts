import { describe, expect, it } from 'vitest'
import { hostIs } from '../host-is'

describe('hostIs', () => {
  it('should take the domain and names under it', () => {
    expect(hostIs('https://eu2.contabostorage.com', 'contabostorage.com')).toBe(true)
    expect(hostIs('email-smtp.eu-north-1.amazonaws.com', 'amazonaws.com')).toBe(true)
    expect(hostIs('https://<account-id>.r2.cloudflarestorage.com/bucket', 'r2.cloudflarestorage.com')).toBe(true)
  })

  it('should refuse the domain anywhere but the end of the host', () => {
    expect(hostIs('https://amazonaws.com.example.net', 'amazonaws.com')).toBe(false)
    expect(hostIs('https://example.net/?to=amazonaws.com', 'amazonaws.com')).toBe(false)
    expect(hostIs('https://notamazonaws.com', 'amazonaws.com')).toBe(false)
  })
})
