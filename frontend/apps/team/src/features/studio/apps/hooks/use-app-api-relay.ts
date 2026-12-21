import {
  apiRequestOf,
  RpcErrorCode,
  rpcFailure,
  rpcResult,
  toolCallOf,
  type ApiRequest,
} from '@blacksmith/apps-sdk/protocol'
import { useMemo } from 'react'
import { API_URL, getErrorMessage } from '@blacksmith/api'
import { useAppTokens } from '@/api/hooks/apps'
import { appApiUrl, type AppApiTarget } from '../utils/app-api-request'
import { callAppApi, type AppApiAnswer } from '../utils/call-app-api'

const BAD_REQUEST =
  'Studio\'s API takes GET, POST or PATCH on a path under it, such as "tickets/" or "artifacts/<id>/", as the app\'s manifest dates it; the app\'s own backend, under "server/", PUT and DELETE too.'
const BAD_TOOL_CALL = 'A tool call names the tool ("name"), with its "arguments".'
const NOT_HERE = "Studio's API is not open to this tab."

/** Makes a screen's calls to Studio's API for it, and to its app's own tools, as the person using it in this project.
 *  The screen never holds the token: Studio has one when it needs one, and drops it when it is refused. */
export function useAppApiRelay(target: AppApiTarget, projectId: string) {
  const tokens = useAppTokens()
  return useMemo(() => {
    /** Makes one call, answering the screen with what `answered` makes of Studio's answer. */
    const call = async (id: string | number, request: ApiRequest, answered: (answer: AppApiAnswer) => object) => {
      const url = appApiUrl(API_URL, target.studioApi, request.path)
      if (!url) return rpcFailure(id, RpcErrorCode.InvalidParams, BAD_REQUEST)
      try {
        const token = await tokens.tokenFor(projectId, target.installationId)
        const answer = await callAppApi(url, token, request)
        if (answer.status === 401) tokens.drop(projectId, target.installationId)
        return answered(answer)
      } catch (error) {
        return rpcFailure(id, RpcErrorCode.Failed, getErrorMessage(error))
      }
    }
    return {
      request: async (id: string | number, params: unknown) => {
        if (!projectId) return rpcFailure(id, RpcErrorCode.MethodNotFound, NOT_HERE)
        const request = apiRequestOf(params)
        if (!request) return rpcFailure(id, RpcErrorCode.InvalidParams, BAD_REQUEST)
        return call(id, request, (answer) => rpcResult(id, answer))
      },
      /** The tool's own result, as the agent gets it. */
      callTool: async (id: string | number, params: unknown) => {
        if (!projectId) return rpcFailure(id, RpcErrorCode.MethodNotFound, NOT_HERE)
        const tool = toolCallOf(params)
        if (!tool) return rpcFailure(id, RpcErrorCode.InvalidParams, BAD_TOOL_CALL)
        return call(id, { method: 'POST', path: 'tools/call/', body: tool }, (answer) =>
          answer.status === 200
            ? rpcResult(id, answer.body)
            : rpcFailure(id, RpcErrorCode.Failed, getErrorMessage(answer.body)),
        )
      },
    }
  }, [target, projectId, tokens])
}
