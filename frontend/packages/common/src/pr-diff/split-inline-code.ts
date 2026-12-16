export interface TextRun {
  text: string
  isCode: boolean
}

/** A reviewer's sentence cut at its backtick pairs. An unmatched
 *  backtick stays in the text as written. */
export function splitInlineCode(text: string): TextRun[] {
  const runs: TextRun[] = []
  const pattern = /`([^`\n]+)`/g
  let last = 0
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0
    if (start > last) runs.push({ text: text.slice(last, start), isCode: false })
    runs.push({ text: match[1] ?? '', isCode: true })
    last = start + match[0].length
  }
  if (last < text.length) runs.push({ text: text.slice(last), isCode: false })
  return runs
}
