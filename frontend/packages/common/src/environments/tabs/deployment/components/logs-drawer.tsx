import { useState } from 'react'
import pluralize from 'pluralize'
import { Box, HStack } from '@chakra-ui/react'
import { DrawerPanel, LiveDot, Text, UnderlineTabs } from '@blacksmith/ui-kit'
import type { RuntimeViewModel } from '../hooks/use-runtime-view'
import { containerSummary } from '../utils/container-status'
import { logsDrawerTabs, type LogsDrawerTab } from '../utils/logs-drawer-tabs'
import { ContainerTerminal } from './container-terminal'
import { RuntimeLogPanel } from './runtime-log-panel'
import { ServiceDetails } from './service-details'

/** A drawer on the right: one service, all that is known about it first, its logs a tab away and, for managers, a
 *  terminal inside it; or every service's logs together, narrowed to one with the pills. */
export function LogsDrawer({ view }: { view: RuntimeViewModel }) {
  const [tab, setTab] = useState<LogsDrawerTab>('details')
  const { opened, network } = view
  const close = () => {
    setTab('details')
    view.close()
  }
  return (
    <DrawerPanel
      isOpen={view.isDrawerOpen}
      onClose={close}
      size="lg"
      eyebrow={opened ? 'Service' : 'Logs'}
      title={opened ? opened.service || opened.name : 'All services'}
      subtitle={opened ? containerSummary(opened) : 'What every service prints as it runs, newest at the bottom.'}
      titleEnd={
        <HStack spacing="sm" flexShrink={0}>
          <Text fontSize="12px" color="ink.faint">
            {pluralize('line', view.log.lineCount, true)}
          </Text>
          <HStack spacing="xs">
            <LiveDot intent="working" size="sm" />
            <Text fontSize="12px" color="ink.muted">
              Live
            </Text>
          </HStack>
        </HStack>
      }
      bodyProps={{ p: 0, display: 'flex', flexDirection: 'column' }}
    >
      {opened && (
        <Box h="40px" px="lg" borderBottom="1px solid" borderColor="border.subtle">
          <UnderlineTabs<LogsDrawerTab>
            tabs={logsDrawerTabs(view.canOpenTerminal).map(({ value, label, icon: Icon }) => ({
              value,
              label,
              icon: <Icon size={14} aria-hidden />,
            }))}
            value={tab}
            onChange={setTab}
            ariaLabel="Details, logs or terminal"
          />
        </Box>
      )}
      {opened && tab === 'terminal' ? (
        <ContainerTerminal projectId={view.projectId} deploymentId={view.deploymentId} container={opened.name} />
      ) : opened && tab === 'details' && network ? (
        <Box p="lg">
          <ServiceDetails container={opened} network={network} />
        </Box>
      ) : (
        <RuntimeLogPanel view={view} maxH="calc(100vh - 260px)" />
      )}
    </DrawerPanel>
  )
}
