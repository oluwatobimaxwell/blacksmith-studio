/** A ticket handed to a chat, as `TaskToChat.brief` on the server writes it: its first line names the ticket and its
 *  second gives its ids, then what it asks, then the closing line; what the person added follows. Change neither side
 *  alone. */
const OPENING = /^Work on (\S+): (.+)$/
const IDS = /^Ticket (\S+) on sprint (\S+)$/
const CLOSING = 'Run the tests for what you change, then open a pull request.'

export interface TaskBrief {
  code: string
  title: string
  /** '' in a brief written before tickets carried their ids. */
  taskId: string
  sprintId: string
  description: string
}

/** The ticket a message hands on, and the words the person added after it; a message that hands on none comes back
 *  as it was. */
export function taskBriefInMessage(text: string): { brief: TaskBrief | null; text: string } {
  const [first = '', second = '', ...rest] = text.split('\n')
  const opening = OPENING.exec(first.trim())
  // A brief written before tickets carried their ids has none: it reads the same, with no way to open the ticket.
  const ids = IDS.exec(second.trim())
  const body = (ids ? rest : [second, ...rest]).join('\n')
  const closingAt = body.indexOf(CLOSING)
  if (!opening || closingAt === -1) return { brief: null, text }
  return {
    brief: {
      code: opening[1] ?? '',
      title: opening[2] ?? '',
      taskId: ids?.[1] ?? '',
      sprintId: ids?.[2] ?? '',
      description: body.slice(0, closingAt).trim(),
    },
    text: body.slice(closingAt + CLOSING.length).trim(),
  }
}

/** A ticket's brief as the chat shows it while the server writes the whole of it: which ticket, and what the person
 *  added. */
export function briefOf(ticket: { code: string; title: string }, note: string): string {
  return [`Work on ${ticket.code}: ${ticket.title}`, CLOSING, note.trim()].filter(Boolean).join('\n\n')
}

/** Whether what a ticket asks runs past the few lines its card shows folded. */
export const isLongBrief = (description: string) => description.length > 260 || description.split('\n').length > 4
