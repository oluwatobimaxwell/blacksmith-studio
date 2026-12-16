/** The highlights comments paint the doc with, without changing it: the text a new comment is being written about,
 *  and the text each thread is about. Styled in the editor's stylesheet as
 *  `::highlight(<name>)`. */
export const CommentHighlight = {
  draft: 'bs-block-comment',
  thread: 'bs-block-thread',
  activeThread: 'bs-block-thread-active',
} as const

type CommentHighlightName = (typeof CommentHighlight)[keyof typeof CommentHighlight]

function canHighlight() {
  return typeof CSS !== 'undefined' && 'highlights' in CSS
}

/** Paints these ranges with one highlight, in place of what it painted before. */
export function paintHighlight(name: CommentHighlightName, ranges: Range[]) {
  if (!canHighlight()) return
  if (ranges.length === 0) CSS.highlights.delete(name)
  else CSS.highlights.set(name, new Highlight(...ranges))
}

export function clearHighlight(name: CommentHighlightName) {
  if (canHighlight()) CSS.highlights.delete(name)
}
