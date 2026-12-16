import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { homeSectionHref } from '../utils'

/** Where each of the home's sections opens, for the links the overview sends the reader along. */
export function useHomeSectionHrefs() {
  const home = useBuildPath().build(Path.Project)
  return {
    sprint: homeSectionHref(home, 'sprint'),
    pullRequests: homeSectionHref(home, 'pull-requests'),
    environments: homeSectionHref(home, 'environments'),
  }
}
