import pluralize from 'pluralize'
import { Plug } from 'lucide-react'
import { Link as RouterLink } from 'react-router-dom'
import type { RunConnector } from '@blacksmith/api'
import { Link, Text } from '@blacksmith/ui-kit'
import { ConnectorAccountButton, ConnectorLogo } from '@/features/connectors'
import { DetailRow } from '../../screen/components/details/detail-row'
import { DetailRows } from '../../screen/components/details/detail-rows'
import { DetailSection } from '../../screen/components/details/detail-section'
import { useChatConnectors } from '../hooks/use-chat-connectors'
import { connectorsSummary } from '../utils/connectors-summary'

interface Props {
  projectId: string
  /** The connectors the open session loaded, or null with none open: a change to them then waits for the next. */
  session: readonly RunConnector[] | null
}

/** The outside services the agent can use in this chat, a row each with signing in to those its members sign in to;
 *  where they are turned on, at the header's end; and, in a session using some, that a change waits for the next. */
export function ConnectorsSection({ projectId, session }: Props) {
  const chat = useChatConnectors(projectId, session)
  const count = chat.connectors.length
  return (
    <DetailSection
      id="connectors"
      label="Connectors"
      summary={connectorsSummary(chat.connectors) || (count ? pluralize('connector', count, true) : 'None')}
      action={
        chat.settingsHref && (
          <Link as={RouterLink} to={chat.settingsHref} fontSize="12px" color="ink.muted" _hover={{ color: 'ink' }}>
            Manage
          </Link>
        )
      }
    >
      <DetailRows>
        {chat.connectors.map((connector) => (
          <DetailRow
            key={connector.key}
            icon={<ConnectorLogo catalogueKey={connector.catalogueKey} size="xs" />}
            meta={
              connector.signsIn && connector.id ? (
                <ConnectorAccountButton
                  connector={{ id: connector.id, name: connector.name }}
                  isConnected={connector.isConnected}
                  account={chat.account}
                />
              ) : (
                connector.toolsOn || undefined
              )
            }
          >
            {connector.name}
          </DetailRow>
        ))}
        {count === 0 && (
          <DetailRow icon={<Plug size={15} />} isMuted>
            {session ? 'None in this session' : 'None on for this project'}
          </DetailRow>
        )}
      </DetailRows>
      {session && count > 0 && (
        <Text fontSize="11.5px" color="ink.faint">
          A change applies from your next session.
        </Text>
      )}
    </DetailSection>
  )
}
