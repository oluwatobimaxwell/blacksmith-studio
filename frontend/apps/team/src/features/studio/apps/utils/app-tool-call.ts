/** The bridge method a screen calls one of its own app's tools with, as MCP Apps names it. */
export const APP_TOOL_METHOD = 'tools/call'

/** A screen's call to one of its app's tools. */
export interface AppToolCall {
  name: string
  arguments: Record<string, unknown>
}

/** The call a screen asked for, or null where it names no tool. */
export function appToolCallOf(params: unknown): AppToolCall | null {
  if (!params || typeof params !== 'object') return null
  const { name, arguments: args } = params as { name?: unknown; arguments?: unknown }
  if (typeof name !== 'string' || !name) return null
  return {
    name,
    arguments: args && typeof args === 'object' && !Array.isArray(args) ? (args as Record<string, unknown>) : {},
  }
}
