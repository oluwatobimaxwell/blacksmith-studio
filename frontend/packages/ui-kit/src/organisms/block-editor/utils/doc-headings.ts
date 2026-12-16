import type { Block } from '@blocknote/core'

/** One entry in a doc's map: a heading, by its block id, level and text. */
export interface DocHeading {
  id: string
  level: number
  text: string
}

interface InlineItem {
  type: string
  text?: string
  content?: InlineItem[] | string
}

function inlineText(content: unknown): string {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return (content as InlineItem[]).map((item) => item.text ?? inlineText(item.content)).join('')
}

/** The headings of a doc in reading order, nested blocks included; empty ones are left out. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function docHeadings(blocks: Block<any, any, any>[]): DocHeading[] {
  return blocks.flatMap((block) => {
    const own: DocHeading[] = []
    if (block.type === 'heading') {
      const text = inlineText(block.content).trim()
      if (text) own.push({ id: block.id, level: Number(block.props.level) || 1, text })
    }
    return [...own, ...docHeadings(block.children)]
  })
}

/** Whether two maps list the same headings, so typing ordinary text leaves the map as it is. */
export function sameHeadings(a: DocHeading[], b: DocHeading[]): boolean {
  return (
    a.length === b.length &&
    a.every((heading, index) => {
      const other = b[index]
      return !!other && heading.id === other.id && heading.level === other.level && heading.text === other.text
    })
  )
}
