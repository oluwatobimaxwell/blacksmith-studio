import { Box } from '@chakra-ui/react'
import { Lock } from 'lucide-react'
import { Text } from '@blacksmith/ui-kit'
import { MachineFrame } from './machine-frame'

/** A sandbox the workspace may have that this server will not run, greyed; the page says why once. */
export function HeldMachine() {
  return (
    <MachineFrame
      isHeld
      screen={
        <Box
          boxSize="36px"
          borderRadius="md"
          border="1px dashed"
          borderColor="border"
          display="grid"
          placeItems="center"
          color="ink.faint"
        >
          <Lock size={14} aria-hidden />
        </Box>
      }
    >
      <Text fontSize="14px" color="ink.faint">
        Not on this server
      </Text>
    </MachineFrame>
  )
}
