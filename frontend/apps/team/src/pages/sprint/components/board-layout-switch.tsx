import { SegmentedControl } from '@blacksmith/ui-kit'
import type { BoardView } from '../hooks'
import { BOARD_LAYOUTS } from '../utils'

interface Props {
  value: BoardView
  onChange: (next: BoardView) => void
}

/** The Tasks tab's, the backlog's and the Flow board's switch between the board and the list. */
export function BoardLayoutSwitch({ value, onChange }: Props) {
  return (
    <SegmentedControl<BoardView>
      ariaLabel="Layout"
      size="xs"
      isFullWidth={false}
      options={BOARD_LAYOUTS}
      value={value}
      onChange={onChange}
      flexShrink={0}
    />
  )
}
