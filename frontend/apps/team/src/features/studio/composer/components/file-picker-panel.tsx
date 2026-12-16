import type { RefObject } from 'react'
import { FolderSearch, TriangleAlert } from 'lucide-react'
import type { CodebaseSource } from '@blacksmith/common/queries/projects'
import { Spinner, Text } from '@blacksmith/ui-kit'
import { Center } from '@chakra-ui/react'
import { useFilePicker } from '../hooks/use-file-picker'
import type { PathReference } from '../utils/code-references'
import { FilePickerRow } from './file-picker-row'
import { KeyHint } from './key-hint'
import { PickerEmpty } from './picker-empty'
import { PickerOption } from './picker-option'
import { PickerPanel } from './picker-panel'

interface Props {
  source: CodebaseSource
  searchRef: RefObject<HTMLInputElement | null>
  onPick: (reference: PathReference) => void
  onClose: () => void
}

/** The codebase's files and folders, open: a search that is a path, a folder listed at a time, and the keys that
 *  work. A pick goes to the message. */
export function FilePickerPanel({ source, searchRef, onPick, onClose }: Props) {
  const picker = useFilePicker(source, onPick, onClose)
  return (
    <PickerPanel
      searchRef={searchRef}
      query={picker.query}
      onQuery={picker.setQuery}
      placeholder="Search files, or type a path"
      label="Files and folders"
      listRef={picker.listRef}
      hints={
        <>
          <KeyHint keys={['↑', '↓']} label="to move" />
          <KeyHint keys={['↵']} label="to add" />
          <KeyHint keys={['⇥']} label="to open a folder" />
        </>
      }
    >
      {picker.isLoading ? (
        <Center py="lg">
          <Spinner size="sm" />
        </Center>
      ) : picker.errorMessage ? (
        <PickerEmpty icon={<TriangleAlert size={18} aria-hidden />}>{picker.errorMessage}</PickerEmpty>
      ) : picker.items.length === 0 ? (
        <PickerEmpty icon={<FolderSearch size={18} aria-hidden />}>Nothing here matches “{picker.query}”.</PickerEmpty>
      ) : (
        picker.items.map((item, index) => (
          <PickerOption
            key={item.path}
            isActive={picker.isActive(index)}
            onMark={() => picker.mark(index)}
            onPick={() => picker.enter(item)}
          >
            <FilePickerRow item={item} isCurrent={item.path === picker.folder} />
          </PickerOption>
        ))
      )}
      {picker.isTruncated && (
        <Text fontSize="11px" color="ink.faint" px="sm" pt="xs">
          Only the first entries show. Type to narrow them.
        </Text>
      )}
    </PickerPanel>
  )
}
