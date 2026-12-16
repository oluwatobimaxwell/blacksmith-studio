import { useMemo } from 'react'
import { MenuToolButton } from './menu-tool-button'
import { PlainToolButton } from './plain-tool-button'
import type { BoardToolOption } from './utils/board-tools'
import { menuToolsOf } from './utils/menu-tools'

/** One tool on the bar: a plain button, or, for one with a menu of tools, the button with its menu. */
export function BoardToolButton({ option }: { option: BoardToolOption }) {
  const items = useMemo(() => menuToolsOf(option), [option])
  if (!items) return <PlainToolButton option={option} />
  return <MenuToolButton option={option} items={items} />
}
