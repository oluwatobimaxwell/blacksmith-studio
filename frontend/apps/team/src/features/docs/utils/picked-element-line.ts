import type { PickedElement } from '@blacksmith/snip-agent/protocol'
import { noteElementDetail } from '@/features/studio/design/utils/note-element'

/** The element a change is asked of, as the agent is told it: where to find it, what it says, and its size. */
export function pickedElementLine(element: PickedElement): string {
  return `The element it is about: ${noteElementDetail(element)}`
}
