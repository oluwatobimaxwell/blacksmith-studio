import { useFormState } from 'react-hook-form'
import { DocumentInput } from '@blacksmith/common/document-editor'
import type { SprintDocument } from '../hooks/use-sprint-document'
import { NAME_RULES } from '../utils/sprint-field-rules'

/** The sprint's name as the page's title. */
export function SprintTitle({ sprint }: { sprint: SprintDocument }) {
  const { register, control } = sprint.form
  // Subscribed, not read off the form: the form changes these in place, which React does not see.
  const { errors } = useFormState({ control })
  return (
    <DocumentInput
      size="title"
      aria-label="Sprint name"
      placeholder="Untitled sprint"
      isDisabled={!sprint.editable}
      error={errors.name?.message}
      {...register('name', NAME_RULES)}
    />
  )
}
