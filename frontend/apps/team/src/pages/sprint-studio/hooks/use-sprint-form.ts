import { useFieldArray, useForm } from 'react-hook-form'
import type { SprintStudio } from '@blacksmith/api'
import { studioToValues } from '../utils/studio-to-values'
import type { SprintFormValues } from '../utils/sprint-form-values'

/** The sprint's form, filled from the sprint as it was when the plan opened. Only a save or the agent fills it again,
 *  so a refetch never replaces what the team is typing. */
export function useSprintForm(studio: SprintStudio) {
  const form = useForm<SprintFormValues>({ defaultValues: studioToValues(studio), mode: 'onTouched' })
  const tasks = useFieldArray({ control: form.control, name: 'tasks', keyName: 'fieldId' })
  return { form, tasks }
}
