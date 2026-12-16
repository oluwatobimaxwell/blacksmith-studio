import type { ContentBlock } from '@blacksmith/ui-kit'

/** The reserved tool name. Owned by the conversation surface, so no
 *  caller-supplied renderer is expected to handle it. */
export const CANVAS_TOOL_NAME = 'render_canvas'

type ToolUseBlock = Extract<ContentBlock, { type: 'tool_use' }>

/** What a canvas call puts on screen: the view, a card for a view
 *  still being drawn, the failed card the reader can retry from, or
 *  nothing at all for a repeat the run had already drawn. One
 *  decision, read by the renderer and by the thread's visibility rule,
 *  so a turn whose only content is a canvas is kept for exactly the
 *  cases that show something. */
export type CanvasShows = 'view' | 'drawing' | 'failure' | 'nothing'

export function isCanvasBlock(block: ContentBlock): block is ToolUseBlock {
  return block.type === 'tool_use' && block.name === CANVAS_TOOL_NAME
}

export function canvasShows(block: ToolUseBlock): CanvasShows {
  if (block.input.drawing === true) return 'drawing'
  if (typeof block.input.canvas_id === 'string' && block.input.canvas_id) {
    return 'view'
  }
  return block.input.already_rendered ? 'nothing' : 'failure'
}
