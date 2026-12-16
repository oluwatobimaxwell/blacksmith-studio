import { DocumentInput } from '@blacksmith/common/document-editor'
import type { SprintDocument } from '../hooks/use-sprint-document'
import { NAME_RULES } from '../utils/sprint-field-rules'

/** The sprint's name as the page's title. */
export function SprintTitle({ sprint }: { sprint: SprintDocument }) {
  const {
    register,
    formState: { errors },
  } = sprint.form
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
