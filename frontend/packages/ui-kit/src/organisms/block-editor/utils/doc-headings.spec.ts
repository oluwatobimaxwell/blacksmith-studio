import { describe, expect, it } from 'vitest'
import { docHeadings } from './doc-headings'

const block = (overrides: Record<string, unknown>) => ({
  id: 'x',
  type: 'paragraph',
  props: {},
  content: [],
  children: [],
  ...overrides,
})

describe('docHeadings', () => {
  it('should list the headings in reading order with their level and text', () => {
    const blocks = [
      block({ id: 'a', type: 'heading', props: { level: 1 }, content: [{ type: 'text', text: 'Plan' }] }),
      block({ id: 'p', content: [{ type: 'text', text: 'Some words' }] }),
      block({
        id: 'b',
        type: 'heading',
        props: { level: 2 },
        content: [
          { type: 'text', text: 'Read ' },
          { type: 'link', content: [{ type: 'text', text: 'the docs' }] },
        ],
      }),
    ]

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(docHeadings(blocks as any)).toEqual([
      { id: 'a', level: 1, text: 'Plan' },
      { id: 'b', level: 2, text: 'Read the docs' },
    ])
  })

  it('should find headings nested in other blocks and leave out empty ones', () => {
    const blocks = [
      block({
        id: 'list',
        children: [block({ id: 'c', type: 'heading', props: { level: 3 }, content: [{ type: 'text', text: 'Deep' }] })],
      }),
      block({ id: 'empty', type: 'heading', props: { level: 2 }, content: [{ type: 'text', text: '  ' }] }),
    ]

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(docHeadings(blocks as any)).toEqual([{ id: 'c', level: 3, text: 'Deep' }])
  })
})
