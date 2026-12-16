import type { RegisterOptions } from 'react-hook-form'
import type { SprintFormValues } from './sprint-form-values'

export const NAME_RULES: RegisterOptions<SprintFormValues, 'name'> = {
  validate: (name) => !!name.trim() || 'Give the sprint a name.',
}

export const END_DATE_RULES: RegisterOptions<SprintFormValues, 'endDate'> = {
  validate: (end, values) => end > values.startDate || 'The sprint has to end after it starts.',
}
