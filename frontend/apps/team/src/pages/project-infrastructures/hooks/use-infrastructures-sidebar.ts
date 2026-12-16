import { addEnvironmentHref, useInfrastructuresModel } from '@blacksmith/common/infrastructures'
import { useRouterPlace } from '@blacksmith/common/place'
import { useEnvironmentSidebar, useInfrastructuresHrefs } from '@/features/infrastructures'
import { useCurrentProject } from '@/shared/hooks'

/** The Infrastructures page's inner sidebar, at the app's address. Its switcher's add opens the page's dialog through
 *  the address, so it works from the rail too. */
export function useInfrastructuresSidebar() {
  const { projectId, project } = useCurrentProject()
  const place = useRouterPlace()
  const model = useInfrastructuresModel(projectId ?? '', useInfrastructuresHrefs())
  return useEnvironmentSidebar(
    model,
    place,
    project?.can_manage ? () => place.go(addEnvironmentHref(place.pathname)) : null,
  )
}
