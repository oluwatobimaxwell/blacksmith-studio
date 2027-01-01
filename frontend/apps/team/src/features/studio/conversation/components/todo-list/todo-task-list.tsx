import { VStack, type StackProps } from '@chakra-ui/react'
import type { TodoTask } from '@blacksmith/common'
import { TodoTaskRow } from './todo-task-row'

/** The agent's tasks one under another, each marked by where it stands. */
export function TodoTaskList({ tasks, ...rest }: { tasks: TodoTask[] } & StackProps) {
  return (
    <VStack align="stretch" spacing="2px" {...rest}>
      {tasks.map((task) => (
        <TodoTaskRow key={task.id} task={task} />
      ))}
    </VStack>
  )
}
