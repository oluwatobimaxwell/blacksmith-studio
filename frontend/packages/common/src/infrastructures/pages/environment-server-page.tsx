import { Server } from 'lucide-react'
import { PlaceLink } from '../../place'
import { Box, VStack } from '@chakra-ui/react'
import { Button, EmptyState, PAGE_SIZE_MAX_W, Skeleton, UnderlineTabs, useIsInPageRail } from '@blacksmith/ui-kit'
import { MainHandoverConfirm } from '../../environments/tabs/server/components/main-handover-confirm'
import { LinkMachineDialog } from '../../machines/components/link-machine-dialog'
import { MachineEditDialogs } from '../../machines/components/machine-edit-dialogs'
import { serverPageTabs, type ServerPageTab } from '../../machines/utils/server-page-tabs'
import { EnvironmentMissing } from '../components/environment-missing'
import { ServerHead } from '../components/server-page/server-head'
import { ServerPageBody } from '../components/server-page/server-page-body'
import { useEnvironmentServer } from '../hooks/use-environment-server'

/** One of an environment's servers on a page of its own: its head, then at a glance with its charts, what runs on
 *  it, its disk and its settings, a tab each. For whoever manages the workspace's servers. */
export default function EnvironmentServerPage() {
  const server = useEnvironmentServer()
  const isInPageRail = useIsInPageRail()
  if (server.isMissing) return <EnvironmentMissing />
  if (server.isLoading) return <Skeleton h="320px" m="lg" borderRadius="xl" />
  if (!server.canManageServers || !server.machine) {
    return (
      <EmptyState
        flex={1}
        justify="center"
        icon={<Server size={22} aria-hidden />}
        title={
          server.canManageServers ? 'This server is not here' : 'Only the workspace’s owners and admins manage servers'
        }
        description={
          server.canManageServers
            ? 'It may have been removed, or moved to another infrastructure.'
            : 'Ask one of them for what you need on it.'
        }
        action={
          <Button as={PlaceLink} to={server.serversHref} size="sm" variant="secondary">
            Back to the servers
          </Button>
        }
      />
    )
  }
  return (
    // In a page's rail, which already sets the width and padding, it adds neither.
    <Box
      w="full"
      {...(isInPageRail ? {} : { maxW: PAGE_SIZE_MAX_W.xl, mx: 'auto', px: { base: 'md', md: 'xl' }, py: 'xl' })}
    >
      <VStack align="stretch" spacing="lg">
        <ServerHead server={server} />
        <Box h="40px">
          <UnderlineTabs<ServerPageTab>
            tabs={serverPageTabs(server.machine)}
            value={server.tab}
            onChange={server.setTab}
            ariaLabel="Server"
          />
        </Box>
        <ServerPageBody server={server} />
      </VStack>
      <MachineEditDialogs edits={server.edits} />
      <MainHandoverConfirm handover={server.handover} />
      <LinkMachineDialog link={server.link} />
    </Box>
  )
}
