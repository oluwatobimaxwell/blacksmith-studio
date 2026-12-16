import { Flex, Text } from '@blacksmith/ui-kit'
import { useMyTasksPage } from './hooks'
import { MyTasksBody } from './my-tasks-body'

/** Every task assigned to you on the project, as a page's right-hand panel shows it: how many, then the list. */
export function MyTasksDetail() {
  const view = useMyTasksPage()
  return (
    <Flex direction="column" gap="md" p="lg">
      {view.summary && (
        <Text fontSize="13px" color="ink.muted">
          {view.summary}
        </Text>
      )}
      <MyTasksBody view={view} />
    </Flex>
  )
}
