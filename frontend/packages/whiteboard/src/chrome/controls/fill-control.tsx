import { colourOf } from '../../elements/shared/board-colours'
import type { ControlProps } from '../../registry/element-definition'
import { ColourControl } from './colour-control'
import { FillStrength } from './fill-strength'

/** The colour what is selected is filled with, and how strong. */
export function FillControl(props: ControlProps) {
  return (
    <ColourControl
      {...props}
      label="Fill"
      shownAs={(colour) => colourOf(colour).swatch}
      below={<FillStrength {...props} />}
    />
  )
}
