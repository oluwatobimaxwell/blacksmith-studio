import { SquareMousePointer } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import type { PickState } from '../../hooks/use-pick'
import { OverlayHint } from '../snip/overlay-hint'

/** At the top of the frame while an element is being picked: what to do, and how to stop. The page itself outlines
 *  the element under the pointer. */
export function PickHint({ pick }: { pick: PickState }) {
  if (!pick.isPicking) return null
  return (
    <OverlayHint icon={<SquareMousePointer size={13} aria-hidden />} text="Click an element on the page to note it">
      <Button size="xs" variant="subtle" onClick={pick.cancel}>
        Cancel
      </Button>
    </OverlayHint>
  )
}
