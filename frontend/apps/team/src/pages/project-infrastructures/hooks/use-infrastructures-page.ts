import { useInfrastructuresSection } from '@blacksmith/common/infrastructures'
import { useRouterPlace } from '@blacksmith/common/place'
import { useInfrastructuresHrefs } from '@/features/infrastructures'
import { useCurrentProject } from '@/shared/hooks'

/** The Infrastructures rail page: the section at the app's address, its head naming the open page as a tab, with
 *  adding an environment. */
export function useInfrastructuresPage() {
  const { projectId } = useCurrentProject()
  return useInfrastructuresSection(projectId ?? '', useInfrastructuresHrefs(), useRouterPlace(), { hasHead: true })
}
