import { ActionDockToggle } from '@blacksmith/ui-kit'
import { useBoard, useBoardApi } from '../store/board-store-context'
import type { BoardToolOption } from './utils/board-tools'

/** A tool on the bar with no menu: a button that takes it in hand, pressed while it is. */
export function PlainToolButton({ option }: { option: BoardToolOption }) {
  const store = useBoardApi()
  const isPressed = useBoard((state) => state.tool === option.tool)
  return (
    <ActionDockToggle
      icon={option.icon}
      label={option.label}
      tooltip={`${option.label} (${option.key})`}
      isPressed={isPressed}
      onClick={() => store.getState().setTool(option.tool)}
    />
  )
}
