import { useCallback } from 'react'
import { API_URL, getErrorMessage } from '@blacksmith/api'
import { useAppTokens } from '@/api/hooks/apps'
import { appApiRequestOf, appApiUrl, type AppApiTarget } from '../utils/app-api-request'
import { rpcFailure, rpcResult } from '../utils/app-bridge'
import { callAppApi } from '../utils/call-app-api'

const BAD_REQUEST =
  'Studio\'s API takes GET, POST or PATCH on a path under it, such as "tickets/" or "artifacts/<id>/", as the app\'s manifest dates it.'

/** Makes a screen's calls to Studio's API for it, as the person using it in this project. The screen never holds the
 *  token: Studio has one when it needs one, and drops it when it is refused. */
export function useAppApiRelay(target: AppApiTarget, projectId: string) {
  const tokens = useAppTokens()
  return useCallback(
    async (id: string | number, params: unknown) => {
      if (!projectId) return rpcFailure(id, -32601, "Studio's API is not open to this tab.")
      const request = appApiRequestOf(params)
      const url = request && appApiUrl(API_URL, target.studioApi, request.path)
      if (!request || !url) return rpcFailure(id, -32602, BAD_REQUEST)
      try {
        const token = await tokens.tokenFor(projectId, target.installationId)
        const answer = await callAppApi(url, token, request)
        if (answer.status === 401) tokens.drop(projectId, target.installationId)
        return rpcResult(id, answer)
      } catch (error) {
        return rpcFailure(id, -32000, getErrorMessage(error))
      }
    },
    [target, projectId, tokens],
  )
}
