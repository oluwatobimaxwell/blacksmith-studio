import { servesBranches } from '../../environments/branch/utils/serves-branches'
import { EnvironmentMissing } from '../components/environment-missing'
import { FeatureEnvironmentOverview } from '../components/feature-environment-overview'
import { ServedEnvironmentOverview } from '../components/served-environment-overview'
import { useOpenEnvironment } from '../hooks/use-open-environment'

/** An environment's Overview: the feature environment's lists its branches, each its own environment; any other's is
 *  how the one branch it serves runs. */
export default function EnvironmentOverviewPage() {
  const { section, environment, isMissing } = useOpenEnvironment()
  if (isMissing) {
    return <EnvironmentMissing />
  }
  return environment && servesBranches(environment.kind) ? (
    <FeatureEnvironmentOverview section={section} environment={environment} />
  ) : (
    <ServedEnvironmentOverview />
  )
}
