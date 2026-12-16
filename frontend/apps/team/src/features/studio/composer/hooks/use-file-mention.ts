import { useDisclosure } from '@blacksmith/ui-kit'
import { useStableCallback } from '@/shared/hooks'
import type { PathReference } from '../utils/code-references'
import { draftActions } from '@/stores'
import { withoutTypedBackslash } from '../utils/typed-backslash'

/** A `\` typed at the start of a word in the box opens the file picker, the box giving the `\` up to it; a file or
 *  folder picked goes to the message as a chip (`onPick`), and the cursor goes back to the box. */
export function useFileMention(draftId: string, onPick: (reference: PathReference) => void, refocus: () => void) {
  const disclosure = useDisclosure()
  const onDraftChange = useStableCallback((next: string) => {
    const without = withoutTypedBackslash(draftActions.get(draftId), next)
    if (without === null) return draftActions.set(draftId, next)
    draftActions.set(draftId, without)
    disclosure.onOpen()
  })
  const close = useStableCallback(() => {
    disclosure.onClose()
    refocus()
  })
  return {
    onDraftChange,
    isOpen: disclosure.isOpen,
    open: disclosure.onOpen,
    close,
    pick: useStableCallback((reference: PathReference) => {
      onPick(reference)
      close()
    }),
  }
}

export type FileMention = ReturnType<typeof useFileMention>
