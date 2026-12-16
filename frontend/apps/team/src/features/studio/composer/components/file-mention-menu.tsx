import { useRef } from 'react'
import { FolderTree } from 'lucide-react'
import type { CodebaseSource } from '@blacksmith/common/queries/projects'
import type { FileMention } from '../hooks/use-file-mention'
import { FilePickerPanel } from './file-picker-panel'
import { TrayPicker } from './tray-picker'

interface Props {
  source: CodebaseSource
  mention: FileMention
  isDisabled?: boolean
}

/** A tool in the composer: a file or folder of the codebase added to the message, picked from a search. A `\` typed
 *  in the box opens it too. */
export function FileMentionMenu({ source, mention, isDisabled = false }: Props) {
  const searchRef = useRef<HTMLInputElement | null>(null)
  return (
    <TrayPicker
      label="Add a file or folder"
      tooltip="Add a file or folder (\)"
      icon={<FolderTree size={15} aria-hidden />}
      isOpen={mention.isOpen}
      onOpen={mention.open}
      onClose={mention.close}
      isDisabled={isDisabled}
      searchRef={searchRef}
    >
      <FilePickerPanel source={source} searchRef={searchRef} onPick={mention.pick} onClose={mention.close} />
    </TrayPicker>
  )
}
