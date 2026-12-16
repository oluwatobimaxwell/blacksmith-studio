import { ChevronDown } from 'lucide-react'
import { Box, Collapse, Flex, VStack } from '@chakra-ui/react'
import { Divider, Text, useDisclosure } from '@blacksmith/ui-kit'
import type { Connector } from '@blacksmith/api'
import type { ConnectorActions } from '../hooks'
import { connectorToolsLine } from '../utils'
import { ConnectorToolRow } from './connector-tool-row'

interface Props {
  connector: Connector
  actions: ConnectorActions
}

/** A connector's tools, folded away under how many are on until someone opens them to turn one on or off. */
export function ConnectorToolList({ connector, actions }: Props) {
  const tools = useDisclosure()
  return (
    <Box borderTopWidth="1px" borderColor="border.subtle" bg="surface.subtle">
      <Flex
        as="button"
        type="button"
        w="full"
        align="center"
        justify="space-between"
        px="md"
        py="sm"
        onClick={tools.onToggle}
        aria-expanded={tools.isOpen}
        _hover={{ color: 'ink' }}
        color="ink.muted"
      >
        <Text fontSize="12.5px" fontWeight={500} color="inherit">
          Tools · {connectorToolsLine(connector)}
        </Text>
        <Box
          as={ChevronDown}
          boxSize="14px"
          transition="transform 0.15s ease"
          transform={tools.isOpen ? 'rotate(180deg)' : undefined}
        />
      </Flex>
      <Collapse in={tools.isOpen} animateOpacity>
        <VStack align="stretch" spacing={0} px="md" pb="sm" divider={<Divider />}>
          {connector.tools.map((tool) => (
            <ConnectorToolRow
              key={tool.name}
              tool={tool}
              onChange={(on) => actions.setTool(connector, tool.name, on)}
            />
          ))}
        </VStack>
      </Collapse>
    </Box>
  )
}
