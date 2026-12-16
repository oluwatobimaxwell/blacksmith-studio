import { describe, expect, it } from 'vitest'
import { codeFence, formatMessage, parseMessage, type CodeReference } from '../utils/code-references'

const LINES: CodeReference = {
  kind: 'lines',
  path: 'src/api/limits.ts',
  side: 'new',
  start: 12,
  end: 14,
  code: 'const limit = 20\nconst page = 1\nexport { limit }',
  note: 'Read the limit from settings.\nNot a constant.',
}

describe('formatMessage', () => {
  it('should put the files first, then the lines quoted, then the words', () => {
    const body = formatMessage(
      [{ kind: 'path', path: 'src/api', isFolder: true }, LINES, { kind: 'path', path: 'README.md', isFolder: false }],
      'Thanks',
    )

    expect(body).toBe(
      '@src/api/ @README.md\n\n' +
        'On `src/api/limits.ts` lines 12-14:\n```typescript\nconst limit = 20\nconst page = 1\nexport { limit }\n```\n' +
        '> Read the limit from settings.\n> Not a constant.\n\n' +
        'Thanks',
    )
  })

  it('should say when the lines are from before the change', () => {
    expect(formatMessage([{ ...LINES, side: 'old', end: 12, note: '' }], '')).toMatch(
      /^On `src\/api\/limits.ts` line 12, before the change:/,
    )
  })
})

describe('parseMessage', () => {
  it('should read back what formatMessage wrote', () => {
    const references: CodeReference[] = [
      { kind: 'path', path: 'src/api', isFolder: true },
      LINES,
      { ...LINES, side: 'old', start: 3, end: 3, code: 'x', note: '' },
    ]

    const parsed = parseMessage(formatMessage(references, 'And tidy up.\n\nThen push.'))

    expect(parsed.paths).toEqual([references[0]])
    expect(parsed.snippets).toEqual([references[1], references[2]])
    expect(parsed.text).toBe('And tidy up.\n\nThen push.')
  })

  it('should keep code with backticks in it whole', () => {
    const code = 'const s = `a`\n```\nnot the end'
    const parsed = parseMessage(formatMessage([{ ...LINES, code }], ''))

    expect(codeFence(code)).toBe('````')
    expect(parsed.snippets[0]?.code).toBe(code)
  })

  it('should read a message that points at nothing as words alone', () => {
    expect(parseMessage('@maya can you look at this?')).toEqual({
      paths: [],
      snippets: [],
      text: '@maya can you look at this?',
    })
  })
})
