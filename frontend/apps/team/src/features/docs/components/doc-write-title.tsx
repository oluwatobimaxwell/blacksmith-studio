import { DocumentTextarea } from '@blacksmith/common/document-editor'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'

/** An artifact's title, written as the heading it reads as: one line, wrapped to fit. */
export function DocWriteTitle({ value, onChange }: { value: string; onChange: (title: string) => void }) {
  return (
    <DocumentTextarea
      size="title"
      aria-label={`${ARTIFACT_WORDS.Document} title`}
      placeholder="What is it called?"
      value={value}
      onChange={(event) => onChange(event.target.value.replace(/\n/g, ' '))}
    />
  )
}
