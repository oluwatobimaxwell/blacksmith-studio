import { useStableCallback } from '@/shared/hooks'
import type { PathReference } from '../utils/code-references'
import { draftActions } from '@/stores'
import { withoutTypedTrigger } from '../utils/typed-trigger'
import type { PlusMenu } from './use-plus-menu'
import { TYPED_VIEWS } from '../utils/plus-view'

/** A `\` typed at the start of a word in the box opens the `+` menu on the files, and an `@` on everything a message
 *  can point at, the box giving the character up to it; a file or folder picked goes to the message as a card
 *  (`onPick`), and the cursor goes back to the box. */
export function useFileMention(
  draftId: string,
  onPick: (reference: PathReference) => void,
  refocus: () => void,
  menu: PlusMenu,
) {
  const onDraftChange = useStableCallback((next: string) => {
    const previous = draftActions.get(draftId)
    for (const [trigger, view] of TYPED_VIEWS) {
      const without = withoutTypedTrigger(previous, next, trigger)
      if (without === null) continue
      draftActions.set(draftId, without)
      return menu.show(view)
    }
    draftActions.set(draftId, next)
  })
  const close = useStableCallback(() => {
    menu.close()
    refocus()
  })
  return {
    onDraftChange,
    close,
    pick: useStableCallback((reference: PathReference) => {
      onPick(reference)
      close()
    }),
  }
}

export type FileMention = ReturnType<typeof useFileMention>
