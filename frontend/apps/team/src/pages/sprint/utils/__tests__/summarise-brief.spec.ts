import { describe, expect, it } from 'vitest'
import { summariseBrief } from '../summarise-brief'

describe('summariseBrief', () => {
  it('should drop heading lines rather than gluing them to the prose', () => {
    const out = summariseBrief('## Why this sprint\n\nProspective students decide from marketing pages.')

    expect(out).toBe('Prospective students decide from marketing pages.')
    expect(out).not.toContain('Why this sprint')
  })

  it('should flatten emphasis, code and links to plain text', () => {
    const out = summariseBrief('Use **bold**, `code`, and [a link](https://example.com) inline.')

    expect(out).toBe('Use bold, code, and a link inline.')
  })

  it('should drop fenced code blocks entirely', () => {
    const out = summariseBrief('Intro line.\n\n```ts\nconst x = 1\n```\n\nOutro.')

    expect(out).not.toContain('const x')
    expect(out).toContain('Intro line.')
  })

  it('should strip list bullets but keep the item text', () => {
    expect(summariseBrief('- first thing\n- second thing')).toBe('first thing second thing')
  })

  it('should return a short brief untouched and unellipsised', () => {
    expect(summariseBrief('Ship the read path first.')).toBe('Ship the read path first.')
  })

  it('should clip a long brief at a word boundary with an ellipsis', () => {
    const out = summariseBrief('word '.repeat(200), 60)

    expect(out.length).toBeLessThanOrEqual(61)
    expect(out.endsWith('…')).toBe(true)
    expect(out).not.toContain('  ')
  })
})
