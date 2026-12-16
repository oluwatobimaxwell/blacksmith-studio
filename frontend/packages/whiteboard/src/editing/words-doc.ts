import type { JSONContent } from '@tiptap/core'
import {
  joinedRuns,
  markedLine,
  markedRuns,
  WORD_MARKS,
  type MarkedRun,
  type WordMark,
} from '../elements/shared/inline-marks'
import { wordLineOf, writtenLine, type WordLine } from '../elements/shared/word-lines'

const LISTS = { bullet: 'bulletList', ordered: 'orderedList' } as const

/** A line's words as a paragraph, each run a text with its marks. */
function paragraphOf(words: string): JSONContent {
  const runs = joinedRuns(markedRuns(words))
  return {
    type: 'paragraph',
    ...(runs.length && {
      content: runs.map((run) => {
        const marks = [
          ...WORD_MARKS.filter((mark) => run[mark]).map((type) => ({ type })),
          ...(run.link ? [{ type: 'link', attrs: { href: run.link } }] : []),
          ...(run.color ? [{ type: 'colour', attrs: { value: run.color } }] : []),
        ]
        return { type: 'text', text: run.text, ...(marks.length && { marks }) }
      }),
    }),
  }
}

/** Marked words as the editor's document: a paragraph a line, lines in a list gathered into one. */
export function wordsToDoc(text: string): JSONContent {
  const content: JSONContent[] = []
  for (const line of text.split('\n').map(wordLineOf)) {
    const item = { type: 'listItem', content: [paragraphOf(line.words)] }
    const last = content.at(-1)
    if (!line.list) content.push(paragraphOf(line.words))
    else if (last?.type === LISTS[line.list]) last.content!.push(item)
    else content.push({ type: LISTS[line.list], content: [item] })
  }
  return { type: 'doc', content }
}

const isWordMark = (name: string): name is WordMark => (WORD_MARKS as readonly string[]).includes(name)

/** A paragraph's words as marked lines: one, or more where it breaks. */
function linesOf(paragraph: JSONContent): string[] {
  const lines: MarkedRun[][] = [[]]
  for (const node of paragraph.content ?? []) {
    if (node.type === 'hardBreak') {
      lines.push([])
      continue
    }
    const run: MarkedRun = { text: node.text ?? '' }
    for (const mark of node.marks ?? []) {
      if (isWordMark(mark.type)) run[mark.type] = true
      if (mark.type === 'link' && mark.attrs?.href) run.link = String(mark.attrs.href)
      if (mark.type === 'colour' && mark.attrs?.value) run.color = String(mark.attrs.value)
    }
    lines.at(-1)!.push(run)
  }
  return lines.map(markedLine)
}

/** The editor's document back as marked words: a line a paragraph, a list's lines with their markers. */
export function docToWords(doc: JSONContent): string {
  const lines: string[] = []
  for (const block of doc.content ?? []) {
    const list = (Object.keys(LISTS) as WordLine['list'][]).find((name) => name && LISTS[name] === block.type)
    if (!list) {
      lines.push(...linesOf(block))
      continue
    }
    ;(block.content ?? []).forEach((item, at) => {
      const [first = '', ...rest] = (item.content ?? []).flatMap(linesOf)
      lines.push(writtenLine({ list, words: first }, at + 1), ...rest)
    })
  }
  return lines.join('\n')
}
