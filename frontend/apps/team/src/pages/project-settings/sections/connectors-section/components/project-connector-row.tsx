import { Flex } from '@chakra-ui/react'
import { RowItem, Switch } from '@blacksmith/ui-kit'
import type { ProjectConnector } from '@blacksmith/api'
import {
  ConnectorAccountButton,
  ConnectorLogo,
  ConnectorOffBadge,
  type ConnectorAccountActions,
} from '@/features/connectors'
import { projectConnectorLine } from '../utils'

interface Props {
  connector: ProjectConnector
  canManage: boolean
  onChange: (enabled: boolean) => void
  account: ConnectorAccountActions
}

/** A workspace connector, on or off for this project's agents. One switched off for the whole workspace says so; one
 *  its members sign in to offers yours. */
export function ProjectConnectorRow({ connector, canManage, onChange, account }: Props) {
  return (
    <Flex align="center" gap="md" py="sm">
      <ConnectorLogo catalogueKey={connector.catalogue_key} size="sm" />
      <RowItem
        flex={1}
        minW={0}
        title={connector.name}
        subtitle={projectConnectorLine(connector)}
        end={
          <Flex align="center" gap="sm">
            {!connector.workspace_enabled && <ConnectorOffBadge />}
            {connector.auth === 'oauth' && (
              <ConnectorAccountButton connector={connector} isConnected={connector.is_connected} account={account} />
            )}
            <Switch
              isChecked={connector.is_enabled}
              isDisabled={!canManage || !connector.workspace_enabled}
              onChange={(event) => onChange(event.target.checked)}
              aria-label={`${connector.name} on for this project`}
            />
          </Flex>
        }
      />
    </Flex>
  )
}
