import { Server } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { Text, Tooltip, useDisclosure } from '@blacksmith/ui-kit'
import { useSandboxesInUse } from '../hooks/use-sandboxes-in-use'
import { SandboxesDrawer } from './sandboxes-drawer'

/** The workspace's machines in use, live, at the end of the sidebar's account row: quiet while some are free, amber once
 *  none is; opening the drawer where they are seen and freed. */
export function SandboxesIndicator({ projectId }: { projectId: string }) {
  const drawer = useDisclosure()
  const inUse = useSandboxesInUse(projectId)
  const label = inUse.said ? `Agent computers: ${inUse.said}` : 'Agent computers'
  return (
    <>
      <Tooltip label={label} placement="top" openDelay={300}>
        <Flex
          as="button"
          type="button"
          aria-label={label}
          align="center"
          gap="6px"
          flexShrink={0}
          h="32px"
          px="sm"
          borderRadius="md"
          color={inUse.isFull ? 'warning' : 'ink.muted'}
          _hover={{ bg: 'surface.subtle', color: inUse.isFull ? 'warning' : 'ink' }}
          _focusVisible={{ outline: 'none', boxShadow: 'focus' }}
          transition="background 0.12s ease, color 0.12s ease"
          onClick={drawer.onOpen}
        >
          <Server size={14} aria-hidden />
          {inUse.short && (
            <Text as="span" fontSize="12px" color="inherit" sx={{ fontVariantNumeric: 'tabular-nums' }} aria-hidden>
              {inUse.short}
            </Text>
          )}
        </Flex>
      </Tooltip>
      <SandboxesDrawer projectId={projectId} isOpen={drawer.isOpen} onClose={drawer.onClose} />
    </>
  )
}
