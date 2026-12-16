import { VStack } from '@chakra-ui/react'
import { PAGE_SIZE_MAX_W, SettingsSectionPage } from '@blacksmith/ui-kit'
import { ServicePlacements } from '../../environments/tabs/server/components/service-placements'
import { LinkMachineDialog } from '../../machines/components/link-machine-dialog'
import { AddServerButton } from '../components/add-server-button'
import { EnvironmentMissing } from '../components/environment-missing'
import { ServersEmpty } from '../components/servers-empty'
import { ServersGrid } from '../components/servers-grid'
import { ServersHero } from '../components/servers-hero'
import { SharedInfrastructureAlert } from '../components/shared-infrastructure-alert'
import { useEnvironmentServers } from '../hooks/use-environment-servers'

/** An environment's Servers: how they stand and how busy they are together, adding another, then each server it
 *  deploys to, a card each opening its own page, and where its services that keep data run. */
export default function EnvironmentServersPage() {
  const servers = useEnvironmentServers()
  if (servers.isMissing) {
    return <EnvironmentMissing />
  }
  return (
    <SettingsSectionPage
      title="Servers"
      description={servers.name}
      contentMaxW={PAGE_SIZE_MAX_W.xl}
      isLoading={servers.isLoading}
    >
      {servers.deploysNowhere ? (
        <ServersEmpty servers={servers} />
      ) : (
        <VStack align="stretch" spacing="lg">
          <ServersHero servers={servers} action={<AddServerButton servers={servers} />} />
          <SharedInfrastructureAlert servers={servers} />
          <ServersGrid servers={servers} />
          <ServicePlacements card={servers.placements} />
        </VStack>
      )}
      <LinkMachineDialog link={servers.link} />
    </SettingsSectionPage>
  )
}
