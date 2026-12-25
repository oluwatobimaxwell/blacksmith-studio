import { redirect, type LoaderFunctionArgs } from 'react-router-dom'
import { projectsRetrieveOptions, queryClient } from '@blacksmith/api'
import { buildPath, type Path } from '@/router/paths'
import { ticketAddress } from '@/shared/ticket-link'
import { routeErrorOf } from './route-error-of'

/** A ticket's old address, as links already sent carry it: the drawer open on it over its project's board, or its
 *  sprint. */
export async function ticketAddressLoader({ params }: LoaderFunctionArgs) {
  const { workspaceId = '', projectId = '', sprintId = '', taskId = '' } = params
  const project = await queryClient
    .fetchQuery(projectsRetrieveOptions({ path: { id: projectId } }))
    .catch((error) => {
      throw routeErrorOf(error)
    })
  const build = (path: Path, extra: Record<string, string>) => buildPath(path, { workspaceId, projectId, ...extra })
  return redirect(ticketAddress(build, project.is_flow === true, { id: taskId, sprint: sprintId }))
}
