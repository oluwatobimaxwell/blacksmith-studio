import { ChevronRight } from 'lucide-react'
import { Box, Collapse } from '@chakra-ui/react'
import { Divider, Flex, Text, useDisclosure } from '@blacksmith/ui-kit'
import type { ContainerGroup } from '../utils/machine-containers'
import { containerGroupRunning } from '../utils/container-group-running'
import { ContainerDots } from './container-dots'
import { ContainerRow } from './container-row'

/** The containers of one preview, project or stack: closed to its name, a dot for each container and how many run,
 *  and opened to every container. */
export function ContainerGroupCard({ group }: { group: ContainerGroup }) {
  const { isOpen, onToggle } = useDisclosure()
  const running = containerGroupRunning(group)
  const bodyId = `containers-${group.key.replace(':', '-')}`
  return (
    <Flex direction="column" borderRadius="lg" borderWidth="1px" borderColor="border.subtle" overflow="hidden">
      <Flex
        as="button"
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={bodyId}
        align="center"
        gap="sm"
        px="md"
        py="sm"
        w="full"
        textAlign="left"
        bg="surface.raised"
        _hover={{ bg: 'surface.hover' }}
        transition="background 120ms ease"
      >
        <Box
          color="ink.faint"
          transform={isOpen ? 'rotate(90deg)' : undefined}
          transition="transform 150ms ease"
          flexShrink={0}
        >
          <ChevronRight size={14} aria-hidden />
        </Box>
        <Flex direction="column" gap="4px" flex={1} minW={0}>
          <Text fontSize="13px" fontWeight={600} color="ink" noOfLines={1} title={group.name}>
            {group.name}
          </Text>
          <Flex align="center" gap="sm">
            <ContainerDots containers={group.containers} />
            <Text fontSize="11.5px" color="ink.faint">
              {group.kind}
            </Text>
          </Flex>
        </Flex>
        <Text
          fontSize="12px"
          color={running.isShort ? 'warning' : 'ink.faint'}
          flexShrink={0}
          sx={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {running.text}
        </Text>
      </Flex>
      <Collapse in={isOpen} animateOpacity>
        <Box id={bodyId}>
          {group.containers.map((container) => (
            <Flex key={container.id} direction="column">
              <Divider borderColor="border.subtle" />
              <ContainerRow container={container} />
            </Flex>
          ))}
        </Box>
      </Collapse>
    </Flex>
  )
}
