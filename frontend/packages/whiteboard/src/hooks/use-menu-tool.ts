import { useState } from 'react'
import type { MenuTool, MenuTools } from '../chrome/utils/menu-tools'
import type { ToolName } from '../store/board-state'
import { useBoard, useBoardApi } from '../store/board-store-context'

/** A bar tool with a menu of tools: the one in hand when it is one of them (the first, for the bar tool picked by its
 *  key), or else the one last chosen; whether one is in hand, and choosing another. */
export function useMenuTool(barTool: string, items: MenuTools) {
  const store = useBoardApi()
  const tool = useBoard((state) => state.tool)
  const [last, setLast] = useState(items[0])
  const held = tool === barTool ? items[0] : items.find((item) => item.tool === tool)
  const current = held ?? last
  const take = (item: MenuTool) => {
    setLast(item)
    store.getState().setTool(item.tool)
  }
  const chooseTool = (chosen: ToolName) => {
    const item = items.find((each) => each.tool === chosen)
    if (item) take(item)
  }
  return { current, inHand: Boolean(held), chooseTool }
}
