import type { SecurityStep } from '@blacksmith/common'
import type { TimelineItem } from '../../conversation/utils/timeline-types'

/** What the agent did to the project's findings in the chat, the latest first, each with the step it was. */
export function securityActions(items: readonly TimelineItem[]): { id: string; step: SecurityStep }[] {
  return items
    .flatMap((item) => (item.type === 'turn' ? item.blocks : []))
    .flatMap((block) => (block.type === 'work' ? block.steps : []))
    .flatMap((each) => (each.security ? [{ id: each.id, step: each.security }] : []))
    .reverse()
}
