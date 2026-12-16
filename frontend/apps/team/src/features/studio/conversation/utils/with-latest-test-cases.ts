import type { TimelineItem, TurnBlock } from './timeline-types'

/** The skill that writes test cases. */
const TEST_CASES = 'test-cases'

const writesCases = (block: TurnBlock) => block.type === 'skill' && block.name === TEST_CASES

/** The chat with its latest use of the test-cases skill marked to draw how its test cases stand under its turn: the
 *  checklist belongs to the chat, so only the latest round shows it, as a QA run's does. */
export function withLatestTestCases(items: readonly TimelineItem[]): TimelineItem[] {
  let at = items.length - 1
  while (
    at >= 0 &&
    !(items[at]?.type === 'turn' && (items[at] as Extract<TimelineItem, { type: 'turn' }>).blocks.some(writesCases))
  )
    at -= 1
  if (at < 0) return [...items]
  return items.map((item, index) =>
    index === at && item.type === 'turn'
      ? {
          ...item,
          blocks: item.blocks.map((block) =>
            writesCases(block) && block.type === 'skill' ? { ...block, drawsCases: true } : block,
          ),
        }
      : item,
  )
}
