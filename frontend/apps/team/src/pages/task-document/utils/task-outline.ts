import type { DocumentOutlineItem } from '@blacksmith/common/document-editor'
import type { TaskFormValues } from './task-form-values'
import { TASK_SECTIONS } from './task-sections'

/** The task's sections as the contents rail lists them: whether each is written, and how many it waits on. */
export function taskOutline(values: Pick<TaskFormValues, 'description' | 'waitsOn'>): DocumentOutlineItem[] {
  return [
    { id: 'description', label: TASK_SECTIONS.description.title, isComplete: !!values.description.trim() },
    {
      id: 'links',
      label: TASK_SECTIONS.links.title,
      hint: values.waitsOn.length || undefined,
      isComplete: values.waitsOn.length > 0,
    },
  ]
}
