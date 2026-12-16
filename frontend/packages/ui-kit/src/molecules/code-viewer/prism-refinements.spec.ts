import { describe, expect, it } from 'vitest'
import { normalizeTokens, Prism } from 'prism-react-renderer'
import './register-languages'
import { hueOfTypes } from './syntax-groups'

/** Each word of `code` with the colour the viewer and the editor draw it in. */
function huesOf(code: string, language: string): Record<string, string> {
  const hues: Record<string, string> = {}
  for (const line of normalizeTokens(Prism.tokenize(code, Prism.languages[language]!))) {
    for (const token of line) {
      const word = token.content.trim()
      if (word) hues[word] = hueOfTypes(token.types)
    }
  }
  return hues
}

describe('prism refinements', () => {
  it('should colour TypeScript method calls as functions and property reads as variables', () => {
    const hues = huesOf('const total = items.reduce((sum, item) => sum + item.size, 0)', 'typescript')

    expect(hues.reduce).toBe('function')
    expect(hues.size).toBe('variable')
  })

  it('should colour type references as types', () => {
    expect(huesOf('const a: Props = make()', 'typescript').Props).toBe('type')
  })

  it('should colour control flow apart from declarations, as VS Code does', () => {
    const hues = huesOf(
      "import { a } from 'b'\nexport async function f() {\n  if (a) return await g()\n}",
      'typescript',
    )

    expect(hues.import).toBe('control')
    expect(hues.from).toBe('control')
    expect(hues.if).toBe('control')
    expect(hues.return).toBe('control')
    expect(hues.await).toBe('control')
    expect(hues.function).toBe('keyword')
    expect(hues.async).toBe('keyword')
  })

  it('should not take a property named like a keyword for control flow', () => {
    expect(huesOf('const r = res.return', 'typescript').return).toBe('variable')
  })

  it('should colour JSX tags and attributes', () => {
    const hues = huesOf('const a = <div className="x">{b}</div>', 'tsx')

    expect(hues.div).toBe('tag')
    expect(hues.className).toBe('attribute')
  })

  it('should colour Python calls, attributes, class names, constants, self, builtins and decorators', () => {
    const hues = huesOf(
      '@property\ndef live(self):\n    return Task(MAX_ITEMS).items if len(self.ok) else None',
      'python',
    )

    expect(hues['@property']).toBe('function')
    expect(hues.Task).toBe('function')
    expect(hues.len).toBe('function')
    expect(hues.MAX_ITEMS).toBe('constant')
    expect(hues.items).toBe('variable')
    expect(hues.self).toBe('keyword')
    expect(hues.None).toBe('keyword')
    expect(hues.def).toBe('keyword')
    expect(hues.return).toBe('control')
  })

  it('should colour a Python class name that is not called as a type', () => {
    expect(huesOf('class Task(BaseModel):\n    pass', 'python').BaseModel).toBe('type')
  })
})
