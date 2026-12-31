import { Box } from '@chakra-ui/react'
import { Monitor } from 'lucide-react'
import { Text } from '@blacksmith/ui-kit'
import { MachineFrame } from './machine-frame'

/** A sandbox the workspace may have that nothing runs in: free for the next turn. */
export function OpenMachine() {
  return (
    <MachineFrame
      isOpen
      screen={
        <Box
          boxSize="36px"
          borderRadius="md"
          border="1px solid"
          borderColor="border"
          color="ink.faint"
          display="grid"
          placeItems="center"
        >
          <Monitor size={16} aria-hidden />
        </Box>
      }
    >
      <Text fontSize="14px" color="ink.muted">
        Free
      </Text>
    </MachineFrame>
  )
}
