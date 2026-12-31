import { useEffect } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { studioActions, VIEW_PARAMS, viewFromAddress } from '@/stores'

/** An address that says how to show the chat, from a link shared or kept from before: a tab in its path, the rest in
 *  its query. It is read into the chat's view once, and the address put back to the chat alone. Whether it is still
 *  being put back. */
export function useAddressIntoStudio(sessionId: string): boolean {
  const { view } = useParams<{ view?: string }>()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const p = useBuildPath()
  const arrived = sessionId ? viewFromAddress(view, params) : null

  // After the commit, as the router's own <Navigate> does: it only follows the address once it has mounted.
  useEffect(() => {
    if (!arrived) return
    studioActions.update(sessionId, arrived)
    const rest = new URLSearchParams(params)
    VIEW_PARAMS.forEach((name) => rest.delete(name))
    navigate({ pathname: p.build(Path.ProjectStudioChat, { sessionId }), search: rest.toString() }, { replace: true })
  }, [arrived !== null]) // eslint-disable-line react-hooks/exhaustive-deps

  return arrived !== null
}
