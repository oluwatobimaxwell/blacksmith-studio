import { environmentPlace } from '../utils/environment-sections'
import { useInfrastructuresScope } from './use-infrastructures-scope'

/** The environment the section's place opens, and the deploy or server named under it; `isMissing` once the section
 *  has loaded without it. */
export function useOpenEnvironment() {
  const section = useInfrastructuresScope()
  const { environmentId, itemId } = environmentPlace(section.place.pathname, section.hrefs.section)
  const environment = section.environments.find((each) => each.id === environmentId) ?? null
  return { section, environment, itemId, isMissing: !environment && !section.isLoading }
}
