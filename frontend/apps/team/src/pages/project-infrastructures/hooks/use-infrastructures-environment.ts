import { addEnvironmentHref, useInfrastructuresModel } from '@blacksmith/common/infrastructures'
import { useRouterPlace } from '@blacksmith/common/place'
import { useEnvironmentSidebar, useInfrastructuresHrefs } from '@/features/infrastructures'
import { useCurrentProject } from '@/shared/hooks'

/** The environment the Infrastructures page has open, with the others to switch to, at the app's address. Adding one
 *  opens the page's dialog through the address. None for a project with no environment. */
export function useInfrastructuresEnvironment() {
  const { projectId, project } = useCurrentProject()
  const place = useRouterPlace()
  const model = useInfrastructuresModel(projectId ?? '', useInfrastructuresHrefs())
  return useEnvironmentSidebar(
    model,
    place,
    project?.can_manage ? () => place.go(addEnvironmentHref(place.pathname)) : null,
  )
}
