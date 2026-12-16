import { Plug } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { VStack } from '@chakra-ui/react'
import { Divider, EmptyState, SettingsSectionPage } from '@blacksmith/ui-kit'
import { ProjectConnectorRow } from './components/project-connector-row'
import { useProjectConnectorsSection } from './hooks'

/** Which of the workspace's connectors this project's agents can use in their chats. */
export default function ConnectorsSection() {
  const { projectId = '' } = useParams<{ projectId: string }>()
  const section = useProjectConnectorsSection(projectId)
  return (
    <SettingsSectionPage
      title="Connectors"
      description="Outside services the agent can use in this project's chats. Your workspace adds them; turn on the ones this project needs."
      isLoading={section.isLoading}
    >
      {section.connectors.length === 0 ? (
        <EmptyState
          icon={<Plug size={22} aria-hidden />}
          title="No connectors in this workspace yet"
          description="A workspace admin adds them in the workspace's settings, under Connectors."
        />
      ) : (
        <VStack align="stretch" spacing={0} divider={<Divider />}>
          {section.connectors.map((connector) => (
            <ProjectConnectorRow
              key={connector.id}
              connector={connector}
              canManage={section.canManage}
              onChange={(enabled) => section.setEnabled(connector, enabled)}
              account={section.account}
            />
          ))}
        </VStack>
      )}
    </SettingsSectionPage>
  )
}
