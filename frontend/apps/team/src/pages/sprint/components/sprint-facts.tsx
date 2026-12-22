import { Flex } from '@blacksmith/ui-kit'
import type { Sprint } from '@blacksmith/api'
import { InnerSidebarHintMark } from '@/shared/components/studio-frame'
import { sprintHint, sprintLine } from '@/shared/utils'

/** The sprint in one grey line under its name, as its row on the Sprints page says it, and how the running one
 *  stands, in colour. */
export function SprintFacts({ sprint }: { sprint: Sprint }) {
  const hint = sprintHint(sprint)
  return (
    <Flex align="center" gap="sm" wrap="wrap">
      {sprintLine(sprint)}
      {hint && <InnerSidebarHintMark hint={hint} />}
    </Flex>
  )
}
