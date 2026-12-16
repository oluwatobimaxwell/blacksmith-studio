import { environmentPlace, environmentSectionHref } from '../utils/environment-sections'
import { infrastructurePageAt } from '../utils/infrastructure-pages'
import { useInfrastructuresScope } from './use-infrastructures-scope'

/** Which of the section's pages its place opens: its start with no environment named, else the environment's page,
 *  none for an address it has no page at, which goes on to the environment's Overview. */
export function useInfrastructuresPageAt() {
  const { place, hrefs } = useInfrastructuresScope()
  const { environmentId, segment, itemId } = environmentPlace(place.pathname, hrefs.section)
  return {
    isStart: !environmentId,
    page: infrastructurePageAt(segment, itemId),
    overviewHref: environmentSectionHref(hrefs.environment(environmentId), 'overview'),
  }
}
