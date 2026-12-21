import { Flex } from '@blacksmith/ui-kit'
import type { Sprint } from '@blacksmith/api'
import { useSprintWorkspace } from '../../hooks/use-sprint-workspace'
import { SprintBody } from '../sprint-body'
import { SprintMenu } from '../sprint-menu'
import { SprintSubHead } from '../sprint-sub-head'

/** One sprint inside another page, as the project home shows the running one: its own small head, then what its page
 *  shows under it. */
export function SprintView({ sprint }: { sprint: Sprint }) {
  const ws = useSprintWorkspace({ sprint })
  return (
    <Flex direction="column" gap="lg">
      <SprintSubHead sprint={sprint} ws={ws} menu={<SprintMenu sprint={sprint} ws={ws} />} />
      <SprintBody sprint={sprint} ws={ws} />
    </Flex>
  )
}
