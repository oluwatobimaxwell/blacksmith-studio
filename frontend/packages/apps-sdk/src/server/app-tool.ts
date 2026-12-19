import type { ToolResult } from '../protocol/tool-result.js'
import type { StudioRequest } from './studio-request.js'

/** One of the app's tools, as its manifest lists it: what the agent is shown, and what running it does. A tool that
 *  throws gives its message back as a failed result. */
export interface AppTool<Args = Record<string, unknown>> {
  name: string
  description?: string
  /** JSON Schema of its arguments. */
  inputSchema?: object
  /** It changes nothing, so Studio may run it without asking. */
  readOnly?: boolean
  run: (args: Args, request: StudioRequest) => string | ToolResult | Promise<string | ToolResult>
}
