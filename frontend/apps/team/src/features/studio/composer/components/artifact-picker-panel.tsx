import type { RefObject } from 'react'
import { SearchX, Shapes } from 'lucide-react'
import { PickerSkeleton } from '@/shared/components/picker-skeleton'
import type { DocRef } from '@blacksmith/common/docs-screen'
import { useArtifactPicker } from '../hooks/use-artifact-picker'
import { ArtifactLine } from './artifact-line'
import { KeyHint } from './key-hint'
import { PickerEmpty } from './picker-empty'
import { PickerOption } from './picker-option'
import { PickerPanel } from './picker-panel'

interface Props {
  projectId: string
  searchRef: RefObject<HTMLInputElement | null>
  onPick: (doc: DocRef) => void
  onClose: () => void
}

/** The project's artifacts in the `+` menu, found by title: one picked goes with the next message, as one dropped on
 *  the chat does. */
export function ArtifactPickerPanel({ projectId, searchRef, onPick, onClose }: Props) {
  const picker = useArtifactPicker(
    projectId,
    (doc) => {
      onPick(doc)
      onClose()
    },
    onClose,
  )
  return (
    <PickerPanel
      searchRef={searchRef}
      query={picker.query}
      onQuery={picker.setQuery}
      placeholder="Search artifacts"
      label="Artifacts"
      listRef={picker.listRef}
      hints={
        <>
          <KeyHint keys={['↑', '↓']} label="to move" />
          <KeyHint keys={['↵']} label="to add" />
        </>
      }
    >
      {picker.isLoading && <PickerSkeleton />}
      {picker.hasNone && (
        <PickerEmpty icon={<Shapes size={18} aria-hidden />}>The project has no artifacts yet.</PickerEmpty>
      )}
      {!picker.isLoading && !picker.hasNone && picker.found.length === 0 && (
        <PickerEmpty icon={<SearchX size={18} aria-hidden />}>No artifact matches “{picker.query}”.</PickerEmpty>
      )}
      {picker.found.map((doc, index) => (
        <PickerOption
          key={doc.id}
          isActive={picker.isActive(index)}
          onMark={() => picker.mark(index)}
          onPick={() => picker.pick(doc)}
        >
          <ArtifactLine doc={doc} />
        </PickerOption>
      ))}
    </PickerPanel>
  )
}
