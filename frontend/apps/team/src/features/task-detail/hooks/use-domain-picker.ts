import type { DomainEnum, Task } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useChangeTaskDomain } from '@/api/hooks/tasks'

/** Changing the task's kind of work from its page, saying so when it is refused. */
export function useDomainPicker(task: Task) {
  const toast = useToast()
  const domain = useChangeTaskDomain()
  return {
    change: (next: DomainEnum) => {
      if (next === task.domain) return
      domain.change({ taskId: task.id, domain: next }, (error) =>
        toast({ intent: 'danger', title: "Couldn't change the kind of work", description: error.message }),
      )
    },
    isChanging: domain.isPending,
  }
}
