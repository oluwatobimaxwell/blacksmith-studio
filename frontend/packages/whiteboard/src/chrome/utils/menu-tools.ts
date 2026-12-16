import { createElement, type ReactElement } from 'react'
import { dockIcon, type ActionDockChoiceOption } from '@blacksmith/ui-kit'
import { definitionOf } from '../../registry/element-registry'
import type { ToolName } from '../../store/board-state'
import { madeBy } from '../../tools/made-by'
import { BOARD_TOOLS, type BoardToolOption } from './board-tools'

export interface MenuTool {
  tool: ToolName
  label: string
  /** The key that picks it, when it has its own. */
  key?: string
  icon: ReactElement
}

/** A menu's tools, never none. */
export type MenuTools = readonly [MenuTool, ...MenuTool[]]

/** The tools in a bar tool's menu: each variant of its type, as shapes come in kinds, then the tools placed within it,
 *  as the arrow sits among the shapes. None for a plain tool. */
export function menuToolsOf(option: BoardToolOption): MenuTools | null {
  const made = madeBy(option.tool)
  const kinds = made ? definitionOf(made.type)?.variants : undefined
  const variants = (kinds?.list ?? []).map((variant) => ({
    tool: `${option.tool}:${variant.name}` as ToolName,
    label: variant.label,
    icon: createElement(kinds!.Icon, { variant: variant.name }),
  }))
  const within = BOARD_TOOLS.filter((each) => each.within === option.tool).map((each) => ({
    tool: each.tool,
    label: each.label,
    key: each.key,
    icon: dockIcon(each.icon),
  }))
  const items: MenuTool[] = [...variants, ...within]
  return items.length ? (items as unknown as MenuTools) : null
}

/** A menu's tools as a floating-bar choice, each named with its key when it has one. */
export function menuChoices(items: MenuTools): ActionDockChoiceOption<ToolName>[] {
  return items.map((item) => ({
    value: item.tool,
    label: item.label,
    icon: item.icon,
    hint: item.key ? `${item.label} (${item.key})` : item.label,
  }))
}
