import type { TodoTask } from '@blacksmith/common'
import { ListTodo } from 'lucide-react'
import { TodoTaskList } from '../../conversation/components/todo-list/todo-task-list'
import { todoProgress, todoTitle } from '../../conversation/utils/todo-progress'
import { ComposerNotice } from './composer-notice'

/** The agent's task list over the composer while its turn works, as Claude Code keeps it: what it is on now and how
 *  far it has got, over the tasks ticking off. Nothing when no turn is working on one. */
export function TaskListNotice({ tasks }: { tasks: TodoTask[] | null }) {
  if (!tasks) return null
  const progress = todoProgress(tasks)
  return (
    <ComposerNotice
      icon={ListTodo}
      title={todoTitle(progress, true)}
      detail={`${progress.done} of ${progress.total}`}
      isLive={progress.current !== null}
    >
      <TodoTaskList tasks={tasks} />
    </ComposerNotice>
  )
}
