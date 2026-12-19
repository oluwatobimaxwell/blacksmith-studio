import { useMemo } from 'react'
import { API_URL, getErrorMessage } from '@blacksmith/api'
import { useAppTokens } from '@/api/hooks/apps'
import { appApiRequestOf, appApiUrl, type AppApiRequest, type AppApiTarget } from '../utils/app-api-request'
import { rpcFailure, rpcResult } from '../utils/app-bridge'
import { appToolCallOf } from '../utils/app-tool-call'
import { callAppApi, type AppApiAnswer } from '../utils/call-app-api'

const BAD_REQUEST =
  'Studio\'s API takes GET, POST or PATCH on a path under it, such as "tickets/" or "artifacts/<id>/", as the app\'s manifest dates it.'
const BAD_TOOL_CALL = 'A tool call names the tool ("name"), with its "arguments".'
const NOT_HERE = "Studio's API is not open to this tab."

/** Makes a screen's calls to Studio's API for it, and to its app's own tools, as the person using it in this project.
 *  The screen never holds the token: Studio has one when it needs one, and drops it when it is refused. */
export function useAppApiRelay(target: AppApiTarget, projectId: string) {
  const tokens = useAppTokens()
  return useMemo(() => {
    /** Makes one call, answering the screen with what `answered` makes of Studio's answer. */
    const call = async (id: string | number, request: AppApiRequest, answered: (answer: AppApiAnswer) => object) => {
      const url = appApiUrl(API_URL, target.studioApi, request.path)
      if (!url) return rpcFailure(id, -32602, BAD_REQUEST)
      try {
        const token = await tokens.tokenFor(projectId, target.installationId)
        const answer = await callAppApi(url, token, request)
        if (answer.status === 401) tokens.drop(projectId, target.installationId)
        return answered(answer)
      } catch (error) {
        return rpcFailure(id, -32000, getErrorMessage(error))
      }
    }
    return {
      request: async (id: string | number, params: unknown) => {
        if (!projectId) return rpcFailure(id, -32601, NOT_HERE)
        const request = appApiRequestOf(params)
        if (!request) return rpcFailure(id, -32602, BAD_REQUEST)
        return call(id, request, (answer) => rpcResult(id, answer))
      },
      /** The tool's own result, as the agent gets it. */
      callTool: async (id: string | number, params: unknown) => {
        if (!projectId) return rpcFailure(id, -32601, NOT_HERE)
        const tool = appToolCallOf(params)
        if (!tool) return rpcFailure(id, -32602, BAD_TOOL_CALL)
        return call(id, { method: 'POST', path: 'tools/call/', body: tool }, (answer) =>
          answer.status === 200 ? rpcResult(id, answer.body) : rpcFailure(id, -32000, getErrorMessage(answer.body)),
        )
      },
    }
  }, [target, projectId, tokens])
}
