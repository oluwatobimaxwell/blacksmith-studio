import { useInfrastructuresSection } from '@blacksmith/common/infrastructures'
import { useEnvironmentSidebar, useInfrastructuresHrefs } from '@/features/infrastructures'
import { subjectId, type StudioSubject } from '../../screen/utils/studio-subject'
import { useStudioInfrastructuresPlace } from './use-studio-infrastructures-place'

/** A chat's Infrastructures tab: the project's section, open where the tab was left, and its sidebar, which adds an
 *  environment for those who manage the project. */
export function useStudioInfrastructures(projectId: string, target: StudioSubject) {
  const hrefs = useInfrastructuresHrefs()
  const place = useStudioInfrastructuresPlace(subjectId(target), hrefs.section)
  const section = useInfrastructuresSection(projectId, hrefs, place)
  return { section, sidebar: useEnvironmentSidebar(section, place, section.canManage ? section.adding.open : null) }
}
