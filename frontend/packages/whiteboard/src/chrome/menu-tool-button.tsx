import { useMemo } from 'react'
import { ActionDockChoice } from '@blacksmith/ui-kit'
import type { ToolName } from '../store/board-state'
import { useMenuTool } from '../hooks/use-menu-tool'
import type { BoardToolOption } from './utils/board-tools'
import { menuChoices, type MenuTools } from './utils/menu-tools'

interface Props {
  option: BoardToolOption
  items: MenuTools
}

/** A bar tool with a menu, as the shapes are: the tool last chosen, opening every tool of the menu in a small grid. */
export function MenuToolButton({ option, items }: Props) {
  const tool = useMenuTool(option.tool, items)
  const choices = useMemo(() => menuChoices(items), [items])
  return (
    <ActionDockChoice<ToolName>
      options={choices}
      value={tool.current.tool}
      onChange={tool.chooseTool}
      ariaLabel={option.label}
      isActive={tool.inHand}
      columns={4}
    />
  )
}
