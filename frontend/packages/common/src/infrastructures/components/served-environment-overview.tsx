import { Skeleton } from '@blacksmith/ui-kit'
import { useEnvironmentOverview } from '../hooks/use-environment-overview'
import { EnvironmentCockpit } from './environment-cockpit'
import { FirstDeployCard } from './first-deploy-card'
import { EnvironmentSectionPage } from './environment-section-page'

/** The Overview of an environment that serves one branch: once deployed, its cockpit, how it is and the move that fits,
 *  its services, how it delivers, its recent deploys and how busy its servers are; before its first deploy, what it
 *  still needs. */
export function ServedEnvironmentOverview() {
  const page = useEnvironmentOverview()
  return (
    <EnvironmentSectionPage title="Overview" description={page.name}>
      {page.isLoading ? (
        <Skeleton h="240px" borderRadius="xl" />
      ) : !page.status ? (
        <FirstDeployCard page={page} />
      ) : (
        <EnvironmentCockpit page={page} />
      )}
    </EnvironmentSectionPage>
  )
}
