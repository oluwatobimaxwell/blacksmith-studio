import type { ReactNode } from 'react'
import type { ControlProps } from '../../registry/element-definition'
import { ColourPicker } from './colour-picker'

interface Props extends ControlProps {
  label: string
  /** The CSS colour a colour is shown in. */
  shownAs: (colour: string) => string
  /** Its name in the menu, when not its own. */
  nameOf?: (colour: string) => string
  /** More under the colours, such as how strong a fill is. */
  below?: ReactNode
}

/** A bar button for the colour of what is selected: the board's colours, or any other. */
export function ColourControl({ elements, actions, label, shownAs, nameOf, below }: Props) {
  const current = elements.every((element) => element.color === elements[0]?.color) ? elements[0]?.color : undefined
  return (
    <ColourPicker
      label={label}
      value={(current as string | undefined) ?? 'gray'}
      shownAs={shownAs}
      nameOf={nameOf}
      below={below}
      choose={(color) => actions.update((element) => ({ ...element, color: color ?? 'gray' }))}
    />
  )
}
