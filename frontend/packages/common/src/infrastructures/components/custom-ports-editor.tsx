import { Plus } from 'lucide-react'
import { HStack, VStack } from '@chakra-ui/react'
import { Button, Text } from '@blacksmith/ui-kit'
import type { ServiceEditorModel } from '../hooks/use-service-editor'
import { ServicePortRow } from './service-port-row'

/** Its own ports, each a row: the server's leading to the container's. */
export function CustomPortsEditor({ editor }: { editor: ServiceEditorModel }) {
  return (
    <VStack align="stretch" spacing="sm">
      {editor.portRows.length > 0 && (
        <HStack spacing="sm" pr="40px">
          <Text flex={1} fontSize="12px" color="ink.faint">
            On the server
          </Text>
          <Text as="span" visibility="hidden" fontSize="13px">
            to
          </Text>
          <Text flex={1} fontSize="12px" color="ink.faint">
            In the container
          </Text>
        </HStack>
      )}
      {editor.portRows.map((row, index) => (
        <ServicePortRow key={row.id} editor={editor} index={index} />
      ))}
      <Button
        size="sm"
        variant="subtle"
        alignSelf="flex-start"
        leftIcon={<Plus size={13} aria-hidden />}
        onClick={editor.addPort}
      >
        Add a port
      </Button>
      <Text fontSize="12.5px" color={editor.portsError ? 'danger' : 'ink.muted'}>
        {editor.portsError || (editor.portRows.length ? 'Each must be free on the server.' : 'It opens none.')}
      </Text>
    </VStack>
  )
}
