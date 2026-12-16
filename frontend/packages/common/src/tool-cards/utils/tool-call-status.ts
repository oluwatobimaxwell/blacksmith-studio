import type { BadgeIntent } from '@blacksmith/ui-kit'
import type { ToolCallState } from './tool-call'

/** How a tool call stands, in the words its card and panel show. */
export const TOOL_CALL_STATUS: Record<ToolCallState, { label: string; intent: BadgeIntent }> = {
  working: { label: 'Working', intent: 'neutral' },
  done: { label: 'Done', intent: 'success' },
  failed: { label: 'Did not go through', intent: 'danger' },
}
