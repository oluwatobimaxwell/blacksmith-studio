import { useHomeFacts } from './use-home-facts'
import { useHomeSection } from './use-home-section'
import { useHomeSidebar } from './use-home-sidebar'
import { useOverview } from './use-overview'

/** What the home's inner sidebar shows: its sections with what waits in each. None for a project with nothing in it
 *  yet. */
export function useHomeRailSidebar() {
  const overview = useOverview()
  const groups = useHomeSidebar(useHomeSection(), overview)
  const { projectName, isEmpty } = useHomeFacts(overview)
  return isEmpty ? null : { projectName, groups }
}
