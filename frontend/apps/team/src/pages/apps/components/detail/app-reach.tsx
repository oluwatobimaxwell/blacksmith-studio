import { VStack } from '@chakra-ui/react'
import { Globe, PanelRight } from 'lucide-react'
import { Divider, Heading, Surface, Text } from '@blacksmith/ui-kit'
import { AppPointRow } from './app-point-row'

/** What an uploaded app can do in Studio: show its tab, and reach the outside addresses it named. */
export function AppReach({ hosts }: { hosts: readonly string[] }) {
  return (
    <VStack as="section" align="stretch" spacing="sm">
      <Heading size="sm">What it can do</Heading>
      <Text variant="muted" fontSize="13.5px">
        What it was allowed when it was uploaded.
      </Text>
      <Surface tone="paper" size="xs" p={0} borderRadius="lg" overflow="hidden">
        <AppPointRow
          icon={<PanelRight size={18} />}
          title="Show a tab beside a chat"
          note="In the projects it is on for"
        />
        <Divider />
        <AppPointRow
          icon={<Globe size={18} />}
          title="Reach outside Studio"
          note={hosts.length ? hosts.join(', ') : 'Nowhere: it reaches only its own files'}
          isMono={hosts.length > 0}
        />
      </Surface>
    </VStack>
  )
}
