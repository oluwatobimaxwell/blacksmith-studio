import type { TodoTask } from '@blacksmith/common'
import { ChatStep } from '@blacksmith/ui-kit'
import { ListTodo } from 'lucide-react'
import { isTodoOverComposer, todoProgress, todoTitle } from '../../utils/todo-progress'
import { TodoTaskList } from './todo-task-list'

interface Props {
  tasks: TodoTask[]
  /** Its turn is the one at work now. */
  isTurnAtWork: boolean
}

/** The agent's task list in its turn, once the turn is done with it: one line of how it went, open only if some
 *  were left undone. While the turn works, the list is over the composer, so nothing shows here. */
export function TodoChecklist({ tasks, isTurnAtWork }: Props) {
  if (tasks.length === 0 || isTodoOverComposer(tasks, isTurnAtWork)) return null
  const progress = todoProgress(tasks)
  return (
    <ChatStep icon={ListTodo} title={todoTitle(progress, false)} isOpenAtFirst={!progress.isAllDone}>
      <TodoTaskList tasks={tasks} py="2px" />
    </ChatStep>
  )
}
