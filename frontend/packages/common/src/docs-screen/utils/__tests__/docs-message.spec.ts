import { docReference } from '../doc-reference'
import { describe, expect, it } from 'vitest'
import { docsInMessage, docsMessage } from '../docs-message'

const goals = { key: 'd-1', title: 'Goals', to: '/docs/d-1' }
const setup = { key: 'd-2', title: 'Setup', to: '/docs/d-2' }

describe('docsMessage', () => {
  it('should leave the words alone when no doc waits', () => {
    expect(docsMessage([], ' Hi ')).toBe('Hi')
  })

  it('should name one doc after the words, with where it opens', () => {
    expect(docsMessage([goals], 'Is this still right?')).toBe(
      'Is this still right?\n\nAbout this doc:\n- "Goals" (/docs/d-1)',
    )
  })

  it('should name several docs, and stand alone without words', () => {
    expect(docsMessage([goals, setup], '')).toBe('About these docs:\n- "Goals" (/docs/d-1)\n- "Setup" (/docs/d-2)')
  })
})

describe('docsInMessage', () => {
  it('should read back the docs a message is about, and the words alone', () => {
    expect(docsInMessage(docsMessage([goals, setup], 'Read these'))).toEqual({
      docs: [
        { title: 'Goals', to: '/docs/d-1' },
        { title: 'Setup', to: '/docs/d-2' },
      ],
      text: 'Read these',
    })
  })

  it('should still read a repository doc an older message names by its path', () => {
    expect(docsInMessage('About this doc:\n- "Setup", docs/setup.md in the codebase (/docs/code)').docs).toEqual([
      { title: 'Setup', path: 'docs/setup.md', to: '/docs/code' },
    ])
  })

  it('should read a message from before docs carried where they open', () => {
    expect(docsInMessage('can you read this file?\n\nAbout the doc "CST Brief".')).toEqual({
      docs: [{ title: 'CST Brief' }],
      text: 'can you read this file?',
    })
    expect(docsInMessage('About the docs "Goals" and "Setup" (docs/setup.md in the codebase).').docs).toEqual([
      { title: 'Goals' },
      { title: 'Setup', path: 'docs/setup.md' },
    ])
  })

  it("should name each artifact's type and read it back for its card", () => {
    const board = { key: 'b1', title: 'Login flow', to: '/docs/b1', format: 'whiteboard' }
    const message = docsMessage([board], 'Tidy it')
    expect(message).toContain('- "Login flow", a whiteboard (/docs/b1)')
    const [doc] = docsInMessage(message).docs
    expect(doc).toEqual({ title: 'Login flow', to: '/docs/b1', format: 'whiteboard' })
    expect(docReference(doc!, 0)).toMatchObject({ detail: 'Whiteboard', mark: { color: 'pink.400' } })
  })

  it('should leave a message about no doc as it was', () => {
    expect(docsInMessage('About the doc we spoke of')).toEqual({ docs: [], text: 'About the doc we spoke of' })
  })
})
