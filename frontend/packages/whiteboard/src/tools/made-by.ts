import type { ToolName } from '../store/board-state'

/** What a tool's name makes, when it is a making tool: the element type, and the variant of it when one is named, as
 *  `make:shape:cloud` makes a cloud. */
export function madeBy(name: ToolName | string): { type: string; variant?: string } | null {
  if (!name.startsWith('make:')) return null
  const [type = '', variant] = name.slice('make:'.length).split(':')
  return { type, variant }
}
