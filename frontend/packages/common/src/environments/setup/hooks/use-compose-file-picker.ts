import { useState } from 'react'
import { useDisclosure } from '@blacksmith/ui-kit'
import { isComposeFile } from '../utils/is-compose-file'

/** Picking the Compose file from the project's repository: the file chosen in the tree, and whether it can be one. */
export function useComposeFilePicker(onPick: (path: string) => void) {
  const disclosure = useDisclosure()
  const [picked, setPicked] = useState<string | null>(null)
  const canUse = !!picked && isComposeFile(picked)

  return {
    isOpen: disclosure.isOpen,
    open: () => {
      setPicked(null)
      disclosure.onOpen()
    },
    close: disclosure.onClose,
    picked,
    pick: setPicked,
    canUse,
    use: () => {
      if (!picked || !canUse) return
      onPick(picked)
      disclosure.onClose()
    },
  }
}

export type ComposeFilePickerModel = ReturnType<typeof useComposeFilePicker>
