import { ArrowRight } from 'lucide-react'
import { HStack, VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { ServerPortPreview } from '../utils/server-port-preview'

interface Props {
  ports: ServerPortPreview[]
  /** Said when it opens none. */
  emptyLabel: string
}

/** The ports a service opens on the server, each the server's leading to its container's. */
export function ServerPortList({ ports, emptyLabel }: Props) {
  if (ports.length === 0) {
    return (
      <Text variant="muted" fontSize="13px">
        {emptyLabel}
      </Text>
    )
  }
  return (
    <VStack
      as="ul"
      align="stretch"
      spacing="xs"
      listStyleType="none"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="md"
      px="md"
      py="sm"
    >
      {ports.map((port) => (
        <HStack as="li" key={`${port.server}-${port.container}`} spacing="sm">
          <Text variant="mono" fontSize="12.5px" color="ink" flex={1}>
            {port.server}
          </Text>
          <ArrowRight size={13} aria-label="to" />
          <Text variant="mono" fontSize="12.5px" color="ink.muted" flex={1}>
            {port.container} in the container
          </Text>
        </HStack>
      ))}
    </VStack>
  )
}
