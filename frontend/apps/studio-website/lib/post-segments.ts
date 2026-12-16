import type { PostFigure } from '@/data/blog/post-figure'
import type { PostInlineDiagram } from '@/data/blog/post-inline-diagram'

/** A run of a post's Markdown, one of its figures, or one of its diagrams. */
export type PostSegment = { markdown: string } | { figure: PostFigure } | { diagram: PostInlineDiagram }

/** A line of its own in a post's Markdown that places one of its figures or diagrams. */
const MARK = /^<!-- (figure|diagram):([\w-]+) -->$/gm

/** A post's Markdown cut at its marks, each mark swapped for its figure or diagram. A mark with neither is dropped. */
export function postSegments(
  markdown: string,
  figures: PostFigure[],
  diagrams: PostInlineDiagram[] = [],
): PostSegment[] {
  const segments: PostSegment[] = []
  let from = 0
  for (const match of markdown.matchAll(MARK)) {
    const text = markdown.slice(from, match.index)
    if (text.trim()) segments.push({ markdown: text })
    const [, kind, id] = match
    const figure = kind === 'figure' ? figures.find((candidate) => candidate.id === id) : undefined
    const diagram = kind === 'diagram' ? diagrams.find((candidate) => candidate.id === id) : undefined
    if (figure) segments.push({ figure })
    if (diagram) segments.push({ diagram })
    from = match.index + match[0].length
  }
  const tail = markdown.slice(from)
  if (tail.trim()) segments.push({ markdown: tail })
  return segments
}
