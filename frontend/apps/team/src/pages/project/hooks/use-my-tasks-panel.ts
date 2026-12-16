import { useResetMyTasks } from '@blacksmith/common/my-tasks'
import { useStateParam } from '@blacksmith/common/hooks'
import { MY_TASKS_PANEL } from '@/shared/utils'

/** Whether every task of yours is open in the project home's right-hand panel, kept in the address so a link can open
 *  it. Closing drops the task list's tab and filters too. */
export function useMyTasksPanel() {
  const [value, setValue] = useStateParam(MY_TASKS_PANEL.key, '')
  const resetList = useResetMyTasks()
  return {
    isOpen: value === MY_TASKS_PANEL.open,
    open: () => setValue(MY_TASKS_PANEL.open),
    close: () => {
      resetList()
      setValue('')
    },
  }
}
