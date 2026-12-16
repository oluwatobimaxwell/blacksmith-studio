import { useState } from 'react'
import { useDisclosure } from '@blacksmith/ui-kit'
import type { FixGroup } from '../utils'
import type { FixActionsApi } from './use-fix-actions'

/** Muting a fix once confirmed, with an optional note of why: written in the confirm, kept on its findings, cleared
 *  each time it opens. */
export function useMuteConfirm(group: FixGroup, actions: FixActionsApi) {
  const dialog = useDisclosure()
  const [note, setNote] = useState('')
  return {
    isOpen: dialog.isOpen,
    open: () => {
      setNote('')
      dialog.onOpen()
    },
    close: dialog.onClose,
    note,
    setNote,
    confirm: () => actions.setMuted(group, true, note, dialog.onClose),
  }
}
