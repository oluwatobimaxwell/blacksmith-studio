import { Plus } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Button, SettingsSectionPage } from '@blacksmith/ui-kit'
import { useOrgContext } from '../../components/org-context'
import { AddConnectorDialog, ConnectorCard, ConnectorsGroup, ServiceGrid } from './components'
import { useConnectorsSection } from './hooks'

/** The workspace's connectors: the services its agents can use, and more to connect. Each project turns them on for
 *  itself. */
export default function ConnectorsSection() {
  const { workspaceId } = useOrgContext()
  const section = useConnectorsSection(workspaceId)
  return (
    <SettingsSectionPage
      title="Connectors"
      description="Outside services your agents can use in their chats, through MCP. Agents never see a connector's address or credential, and only the tools you turn on."
      actions={
        <Button variant="primary" size="sm" leftIcon={<Plus size={14} aria-hidden />} onClick={section.flow.open}>
          Add connector
        </Button>
      }
      isLoading={section.isLoading}
    >
      <VStack align="stretch" spacing="xl">
        {section.connected.length > 0 && (
          <ConnectorsGroup title="Connected">
            <VStack align="stretch" spacing="sm">
              {section.connected.map((connector) => (
                <ConnectorCard key={connector.id} connector={connector} actions={section.actions} />
              ))}
            </VStack>
          </ConnectorsGroup>
        )}
        <ConnectorsGroup
          title={section.connected.length > 0 ? 'Add a service' : 'Connect your first service'}
          description="Pick one and paste its key: its address and sign-in are filled in. Then turn it on in the projects that need it."
        >
          <ServiceGrid entries={section.toAdd} onPick={section.flow.pick} onPickCustom={section.flow.pickCustom} />
        </ConnectorsGroup>
      </VStack>
      <AddConnectorDialog flow={section.flow} />
    </SettingsSectionPage>
  )
}
