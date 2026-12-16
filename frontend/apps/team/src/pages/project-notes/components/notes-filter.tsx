import { SegmentedControl } from '@blacksmith/ui-kit'
import type { NotesFilter as NotesFilterValue } from './hooks/use-notes-page'

interface NotesFilterProps {
  value: NotesFilterValue
  onChange: (next: NotesFilterValue) => void
  unresolvedCount: number
  resolvedCount: number
}

/** Single-axis filter for the notes list — swaps between the working
 *  set (default), the merged-PR evidence trail, and everything at
 *  once. Counts sit inline on the labels so the apprentice can see at
 *  a glance whether the "Resolved" bucket has anything worth opening
 *  without clicking through. */
export function NotesFilter({ value, onChange, unresolvedCount, resolvedCount }: NotesFilterProps) {
  return (
    <SegmentedControl<NotesFilterValue>
      ariaLabel="Filter notes"
      isFullWidth={false}
      value={value}
      onChange={onChange}
      options={[
        {
          value: 'unresolved',
          label: `Unresolved · ${unresolvedCount}`,
        },
        {
          value: 'resolved',
          label: `Resolved · ${resolvedCount}`,
        },
        {
          value: 'all',
          label: `All · ${unresolvedCount + resolvedCount}`,
        },
      ]}
    />
  )
}
