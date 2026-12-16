import { useInfrastructuresScope } from '../hooks/use-infrastructures-scope'
import { PlaceRedirect } from '../../place'

/** An address naming an environment the project no longer has: the section's start opens instead, which opens the
 *  first environment, or adding one when there are none. */
export function EnvironmentMissing() {
  const { hrefs } = useInfrastructuresScope()
  return <PlaceRedirect to={hrefs.section} />
}
