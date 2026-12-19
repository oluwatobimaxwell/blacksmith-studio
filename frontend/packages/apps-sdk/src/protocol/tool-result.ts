/** What a tool gives back, as MCP shapes it: text parts, and whether it failed. */
export interface ToolResult {
  content: { type: 'text'; text: string }[]
  isError?: boolean
}

/** The text of a tool's result, its parts together. */
export const toolText = (result: ToolResult) => result.content.map((part) => part.text).join('\n')

/** A result of one text part; failed with `isError`. */
export const toolResult = (text: string, isError = false): ToolResult => ({
  content: [{ type: 'text', text }],
  ...(isError ? { isError: true } : {}),
})
