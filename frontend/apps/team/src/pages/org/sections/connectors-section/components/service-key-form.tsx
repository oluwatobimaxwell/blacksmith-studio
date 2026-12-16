import { ExternalLink } from 'lucide-react'
import { Flex, VStack } from '@chakra-ui/react'
import { Alert, Link, Text, TextField } from '@blacksmith/ui-kit'
import type { CatalogueEntry } from '@blacksmith/api'
import { ConnectorLogo } from '@/features/connectors'

interface Props {
  entry: CatalogueEntry
  value: string
  onChange: (value: string) => void
  error: string
}

/** A built-in service's one question: its key, and where it is made. Nothing to ask of one that needs no sign-in. */
export function ServiceKeyForm({ entry, value, onChange, error }: Props) {
  return (
    <VStack align="stretch" spacing="md">
      <Flex align="center" gap="md">
        <ConnectorLogo catalogueKey={entry.key} />
        <Flex direction="column" minW={0}>
          <Text fontSize="14px" fontWeight={600}>
            {entry.name}
          </Text>
          <Text fontSize="12.5px" color="ink.muted">
            {entry.description}
          </Text>
        </Flex>
      </Flex>
      {error && <Alert intent="danger">{error}</Alert>}
      {entry.auth === 'header' ? (
        <>
          <TextField
            label={entry.key_label}
            type="password"
            autoFocus
            value={value}
            onChange={(event) => onChange(event.target.value)}
            helper={`${entry.key_hint ? `${entry.key_hint} ` : ''}Kept encrypted, never shown again. Everyone's agents use this one key.`}
          />
          {entry.key_url && (
            <Link href={entry.key_url} isExternal fontSize="12.5px" display="inline-flex" alignItems="center" gap="4px">
              Where to make one <ExternalLink size={12} aria-hidden />
            </Link>
          )}
        </>
      ) : entry.auth === 'oauth' ? (
        <Text fontSize="13px" color="ink.muted">
          Each member signs in to {entry.name} with their own account, and the agent in their chats acts as them. You
          sign in first, which adds it; then each project turns it on for its own agents.
        </Text>
      ) : (
        <Text fontSize="13px" color="ink.muted">
          It needs no sign-in. Adding it lists its tools, and each project turns it on for its own agents.
        </Text>
      )}
    </VStack>
  )
}
