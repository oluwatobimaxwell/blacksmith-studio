import { BoardLift } from '../elements/shared/board-lift'
import { BoardPalette } from '../elements/shared/board-palette'
import { registeredDefinitions } from '../registry/element-registry'

/** What every view draws with, set once: the palette, the shadows, and each registered type's own definitions. */
export function ElementDefs() {
  return (
    <defs>
      <BoardPalette />
      <BoardLift />
      {registeredDefinitions().map(({ type, Defs }) => Defs && <Defs key={type} />)}
    </defs>
  )
}
