import { DocumentTextarea } from '@blacksmith/common/document-editor'

/** The one line a doc's card shows, written quietly under its title. */
export function DocSummaryLine({ value, onChange }: { value: string; onChange: (summary: string) => void }) {
  return (
    <DocumentTextarea
      aria-label="Summary"
      placeholder="Add a line about what it is for"
      value={value}
      onChange={(event) => onChange(event.target.value.replace(/\n/g, ' '))}
      fontWeight={400}
      color="ink.muted"
    />
  )
}
