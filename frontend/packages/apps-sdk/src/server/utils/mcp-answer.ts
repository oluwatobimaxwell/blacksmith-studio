import { RpcErrorCode, rpcFailure, rpcResult, type RpcMessage } from '../../protocol/rpc.js'
import { toolResult, type ToolResult } from '../../protocol/tool-result.js'
import { toolCallOf } from '../../protocol/bridge-calls.js'
import type { AppTool } from '../app-tool.js'
import type { StudioRequest } from '../studio-request.js'

/** The MCP version the backend answers Studio in. */
const MCP_PROTOCOL = '2025-06-18'

const resultOf = (given: string | ToolResult): ToolResult => (typeof given === 'string' ? toolResult(given) : given)

/** What Studio is shown of a tool. */
const listedTool = ({ name, description, inputSchema, readOnly }: AppTool) => ({
  name,
  ...(description ? { description } : {}),
  inputSchema: inputSchema ?? { type: 'object', properties: {} },
  ...(readOnly ? { annotations: { readOnlyHint: true } } : {}),
})

async function called(
  tools: ReadonlyMap<string, AppTool>,
  params: unknown,
  request: StudioRequest,
): Promise<ToolResult> {
  const call = toolCallOf(params)
  const tool = call && tools.get(call.name)
  if (!call || !tool) return toolResult(`The app has no tool named ${call?.name}.`, true)
  try {
    return resultOf(await tool.run(call.arguments, request))
  } catch (error) {
    return toolResult(error instanceof Error ? error.message : String(error), true)
  }
}

/** An app's tools, as Studio is shown them and as they are found by name: made once, as they never change. */
export interface AppTools {
  listed: object[]
  byName: ReadonlyMap<string, AppTool>
}

export const appToolsOf = (tools: readonly AppTool[]): AppTools => ({
  listed: tools.map(listedTool),
  byName: new Map(tools.map((tool) => [tool.name, tool])),
})

/** The backend's answer to one MCP request from Studio. */
export async function mcpAnswer(message: RpcMessage, tools: AppTools, request: StudioRequest): Promise<RpcMessage> {
  const answer = (result: unknown) => rpcResult(message.id, result)
  switch (message.method) {
    case 'initialize':
      return answer({ protocolVersion: MCP_PROTOCOL, capabilities: { tools: {} }, serverInfo: { name: 'app' } })
    case 'ping':
      return answer({})
    case 'tools/list':
      return answer({ tools: tools.listed })
    case 'tools/call':
      return answer(await called(tools.byName, message.params, request))
    default:
      return rpcFailure(message.id, RpcErrorCode.MethodNotFound, 'Method not found.')
  }
}
