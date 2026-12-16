/** A design note a message passed on: its ref, where it was seen, and what was noted. */
export interface SentDesignNote {
  ref: string
  where: string
  text: string
}

const COMMAND = /^\/[\w-]+$/
const REVIEW_HEADER = /^\*\*Review comment ([\w-]+)\*\*$/
const DESIGN_HEADER = /^\*\*Design note ([\w-]+)\*\*(?: · (.*))?$/

/** A message passing notes on, as the composer wrote it: the command it runs, the design notes, and the rest, with
 *  each review comment's header taken off its quoted lines so they read as code. The command, when the message opens
 *  with one on its own line, is put back in front of the words. */
export function notesInMessage(body: string): { command: string | null; designNotes: SentDesignNote[]; body: string } {
  const lines = body.split('\n')
  const first = lines[0]?.trim() ?? ''
  const hasNotes = lines.some((line) => REVIEW_HEADER.test(line) || DESIGN_HEADER.test(line))
  if (!hasNotes) return { command: null, designNotes: [], body }
  const command = COMMAND.test(first) ? first : null
  const rest: string[] = []
  const designNotes: SentDesignNote[] = []
  for (let at = command ? 1 : 0; at < lines.length; at += 1) {
    const line = lines[at] ?? ''
    if (REVIEW_HEADER.test(line)) continue
    const design = DESIGN_HEADER.exec(line)
    if (!design) {
      rest.push(line)
      continue
    }
    const said: string[] = []
    while (lines[at + 1]?.startsWith('>')) {
      at += 1
      said.push((lines[at] ?? '').replace(/^> ?/, ''))
    }
    designNotes.push({ ref: design[1] ?? '', where: design[2] ?? '', text: said.join('\n') })
  }
  return { command, designNotes, body: rest.join('\n').replace(/^\n+/, '') }
}
