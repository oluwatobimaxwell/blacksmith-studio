import type { ServerCommand } from '@blacksmith/api'
import type { TimelineItem } from './timeline-types'

/** Each command card in the chat with the command it asked for, by the card's id. Matched newest first by the
 *  command's words, so a command asked twice pairs with each of its asks; a card older than the commands listed has
 *  none. */
export function serverCommandMatches(
  items: readonly TimelineItem[],
  commands: readonly ServerCommand[],
): Record<string, ServerCommand> {
  const unused = [...commands]
  const matches: Record<string, ServerCommand> = {}
  for (const { id, command } of serverCommandCards(items).reverse()) {
    const index = unused.findIndex((each) => each.command === command)
    const [match] = index >= 0 ? unused.splice(index, 1) : []
    if (match) matches[id] = match
  }
  return matches
}

function serverCommandCards(items: readonly TimelineItem[]) {
  return items.flatMap((item) =>
    item.type === 'turn'
      ? item.blocks.flatMap((block) =>
          block.type === 'server-command' ? [{ id: block.id, command: block.ask.command }] : [],
        )
      : [],
  )
}
