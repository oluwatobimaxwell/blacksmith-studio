import { useNavigate } from 'react-router-dom'
import type { UseFormReturn } from 'react-hook-form'
import { useAddTask, useSaveTaskDocument } from '@/api/hooks/task-document'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { documentToValues } from '../utils/document-to-values'
import type { TaskFormValues } from '../utils/task-form-values'
import { valuesToInput } from '../utils/values-to-input'

interface UseTaskSaveArgs {
  sprintId: string
  /** The task being changed; none while it is a new one. */
  taskId: string | undefined
  form: UseFormReturn<TaskFormValues>
  /** A field failed its check. */
  onInvalid: () => void
}

/** Adding a new task to its sprint, or saving a task whole; either way the page goes on to the task once saved. */
export function useTaskSave({ sprintId, taskId, form, onInvalid }: UseTaskSaveArgs) {
  const navigate = useNavigate()
  const p = useBuildPath()
  const add = useAddTask(sprintId)
  const save = useSaveTaskDocument(taskId ?? '')
  const mutation = taskId ? save : add

  return {
    // A refusal shows through `errorMessage`.
    save: form.handleSubmit(
      (values) =>
        mutation.mutate(valuesToInput(values), {
          onSuccess: (saved) => {
            if (!saved?.task) return
            form.reset(documentToValues(saved))
            navigate(p.build(Path.TaskDetail, { sprintId, taskId: saved.task.id }), { replace: !taskId })
          },
        }),
      onInvalid,
    ),
    isSaving: mutation.isPending,
    /** The newest refusal, in the server's words. */
    errorMessage: mutation.errorMessage,
  }
}
