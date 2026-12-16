import { DocumentInput } from '@blacksmith/common/document-editor'
import { TASK_TITLE_RULES } from '@/shared/utils'
import type { TaskEditor } from '../hooks/use-task-editor'

/** The task's title as the page's title. */
export function TaskTitle({ editor }: { editor: TaskEditor }) {
  const {
    register,
    formState: { errors },
  } = editor.form
  return (
    <DocumentInput
      size="title"
      aria-label="Task title"
      placeholder="What needs doing?"
      isDisabled={!editor.editable}
      error={errors.title?.message}
      {...register('title', TASK_TITLE_RULES)}
    />
  )
}
