import { lineInk } from '../../elements/shared/line-ink'
import type { ControlProps } from '../../registry/element-definition'
import { colourName } from '../utils/colour-name'
import { ColourControl } from './colour-control'

/** The colour a line is drawn in, by the pen or between elements: grey is the page's ink. */
export function LineColourControl(props: ControlProps) {
  return (
    <ColourControl
      {...props}
      label="Colour"
      shownAs={lineInk}
      nameOf={(colour) => (colour === 'gray' ? 'Ink' : colourName(colour))}
    />
  )
}
