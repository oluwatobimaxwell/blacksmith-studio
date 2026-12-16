import { Controller } from 'react-hook-form'
import { DocumentProseField, DocumentRichField, DocumentSection } from '@blacksmith/common/document-editor'
import type { SprintDocument } from '../../hooks/use-sprint-document'
import { sectionOf } from '../../utils/section-of'

interface ProseSectionProps {
  sprint: SprintDocument
  /** A section written as prose, named the same as its field. */
  name: 'goal' | 'brief'
  placeholder: string
  minRows?: number
  /** Formatted writing, in markdown, that opens into a big editor; otherwise plain text. */
  isRich?: boolean
}

/** A section that is writing and nothing else: the goal, or the brief. */
export function ProseSection({ sprint, name, placeholder, minRows, isRich }: ProseSectionProps) {
  const section = sectionOf(name)
  return (
    <DocumentSection id={section.id} title={section.title} description={section.description}>
      <Controller
        control={sprint.form.control}
        name={name}
        render={({ field }) =>
          isRich ? (
            <DocumentRichField
              label={section.title}
              description={section.description}
              value={field.value}
              onChange={field.onChange}
              placeholder={placeholder}
              isDisabled={!sprint.editable}
              minHeight="96px"
            />
          ) : (
            <DocumentProseField
              label={section.title}
              value={field.value}
              onChange={field.onChange}
              placeholder={placeholder}
              isDisabled={!sprint.editable}
              minRows={minRows}
            />
          )
        }
      />
    </DocumentSection>
  )
}
