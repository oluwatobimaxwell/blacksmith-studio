import { useForm } from 'react-hook-form'
import type { TaskDocument } from '@blacksmith/api'
import { documentToValues } from '../utils/document-to-values'
import type { TaskFormValues } from '../utils/task-form-values'

/** The task's form, filled from the task as it was when the page opened. Only a save or the agent fills it again, so a
 *  refetch never replaces what the team is typing. */
export function useTaskForm(document: TaskDocument) {
  return useForm<TaskFormValues>({ defaultValues: documentToValues(document), mode: 'onTouched' })
}
