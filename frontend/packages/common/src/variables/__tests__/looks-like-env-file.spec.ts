import { describe, expect, it } from 'vitest'
import { looksLikeEnvFile } from '../utils/looks-like-env-file'

describe('looksLikeEnvFile', () => {
  it('should take two or more KEY=value lines as a file, and one name or value as not', () => {
    expect(looksLikeEnvFile('# app\nDEBUG=true\nexport API_URL=https://api.example.dev\n')).toBe(true)
    expect(looksLikeEnvFile('API_URL')).toBe(false)
    expect(looksLikeEnvFile('API_URL=https://api.example.dev')).toBe(false)
  })
})
