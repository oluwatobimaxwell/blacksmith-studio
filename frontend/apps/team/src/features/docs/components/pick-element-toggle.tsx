import { SquareMousePointer } from 'lucide-react'
import { ActionDockToggle } from '@blacksmith/ui-kit'

interface Props {
  pick: { isPicking: boolean; toggle: () => void }
  /** What the element is picked on, such as "page" or "app". */
  noun: string
}

/** Picking an element on what a floating bar is over, to ask the agent to change it. */
export function PickElementToggle({ pick, noun }: Props) {
  return (
    <ActionDockToggle
      icon={SquareMousePointer}
      label="Pick an element"
      tooltip={pick.isPicking ? `Click an element on the ${noun}, or Esc to stop` : 'Pick an element to change'}
      isPressed={pick.isPicking}
      onClick={pick.toggle}
    />
  )
}
