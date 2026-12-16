import { Controller } from 'react-hook-form'
import { DocumentRichField, DocumentSection } from '@blacksmith/common/document-editor'
import type { TaskEditor } from '../hooks/use-task-editor'
import { TASK_SECTIONS } from '../utils/task-sections'

const SECTION = TASK_SECTIONS.description

/** What the task asks for, written as formatted text that opens into a big editor. */
export function DescriptionSection({ editor }: { editor: TaskEditor }) {
  return (
    <DocumentSection id={SECTION.id} title={SECTION.title} description={SECTION.description}>
      <Controller
        control={editor.form.control}
        name="description"
        render={({ field }) => (
          <DocumentRichField
            label={SECTION.title}
            description={SECTION.description}
            value={field.value}
            onChange={field.onChange}
            placeholder="What to do, and what is true when it is done."
            isDisabled={!editor.editable}
            minHeight="160px"
          />
        )}
      />
    </DocumentSection>
  )
}
