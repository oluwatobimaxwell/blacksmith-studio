import { useFormState } from 'react-hook-form'
import { DocumentInput } from '@blacksmith/common/document-editor'
import { TASK_TITLE_RULES } from '@/shared/utils'
import type { TaskEditor } from '../hooks/use-task-editor'

/** The task's title as the page's title. */
export function TaskTitle({ editor }: { editor: TaskEditor }) {
  const { register, control } = editor.form
  // Subscribed, not read off the form: the form changes these in place, which React does not see.
  const { errors } = useFormState({ control })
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
