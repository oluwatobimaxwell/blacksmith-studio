import { Flex } from '@chakra-ui/react'
import { Surface, Switch, Text } from '@blacksmith/ui-kit'
import type { Connector } from '@blacksmith/api'
import { ConnectorLogo, ConnectorOffBadge } from '@/features/connectors'
import type { ConnectorActions } from '../hooks'
import { connectorSignIn } from '../utils'
import { ConnectorCardMenu } from './connector-card-menu'
import { ConnectorToolList } from './connector-tool-list'

interface Props {
  connector: Connector
  actions: ConnectorActions
}

/** One connected service: its logo, how it signs in and its tools on, whether it is on for the workspace, its menu,
 *  and its tools folded underneath. */
export function ConnectorCard({ connector, actions }: Props) {
  return (
    <Surface tone="paper" size="xs" p={0} borderRadius="xl" overflow="hidden">
      <Flex align="center" gap="md" px="md" py="md">
        <ConnectorLogo catalogueKey={connector.catalogue_key} />
        <Flex direction="column" flex={1} minW={0} gap="2px">
          <Flex align="center" gap="xs" wrap="wrap">
            <Text fontSize="14px" fontWeight={600}>
              {connector.name}
            </Text>
            {!connector.is_enabled && <ConnectorOffBadge />}
          </Flex>
          <Text fontSize="12.5px" color="ink.muted" noOfLines={1}>
            {connectorSignIn(connector)}
          </Text>
          <Text variant="mono" fontSize="11.5px" color="ink.faint" noOfLines={1}>
            {connector.url}
          </Text>
        </Flex>
        <Switch
          isChecked={connector.is_enabled}
          onChange={(event) => actions.setEnabled(connector, event.target.checked)}
          aria-label={`${connector.name} on for the workspace`}
        />
        <ConnectorCardMenu connector={connector} actions={actions} />
      </Flex>
      <ConnectorToolList connector={connector} actions={actions} />
    </Surface>
  )
}
