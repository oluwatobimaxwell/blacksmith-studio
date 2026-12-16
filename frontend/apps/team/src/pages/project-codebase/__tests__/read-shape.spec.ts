import { describe, expect, it } from 'vitest'
import { readShape } from '../utils/setup/parse-config'

describe('readShape', () => {
  it('should read each backend the CLI writes as itself', () => {
    for (const framework of ['django', 'express', 'fastapi', 'spring'] as const) {
      expect(readShape(JSON.stringify({ backend: { framework } }))?.backend).toBe(framework)
    }
  })

  it('should read a config from before the key existed as Django', () => {
    expect(readShape(JSON.stringify({ type: 'fullstack' }))?.backend).toBe('django')
  })

  it('should read a Vue frontend as Vue, and an older config as React', () => {
    expect(readShape(JSON.stringify({ frontend: { framework: 'vue' } }))?.frontend).toBe('vue')
    expect(readShape(JSON.stringify({ frontend: { port: 5173 } }))?.frontend).toBe('react')
  })
})
