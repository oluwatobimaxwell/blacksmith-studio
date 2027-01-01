import { Lock } from 'lucide-react'
import { Box, Center, VStack } from '@chakra-ui/react'
import { Tooltip } from '@blacksmith/ui-kit'
import { COMPUTER_LOOK } from '../utils/computer-look'
import type { DeskComputer } from '../utils/desk-computers'
import { ScreenLines } from './screen-lines'

/** One of the workspace's agent computers, drawn as one: a screen on a stand, lit and busy while an agent works in
 *  it, dark while free, dashed when this server will not run it. What it is shows on hover. */
export function AgentComputer({ computer }: { computer: DeskComputer }) {
  const look = COMPUTER_LOOK[computer.state]
  return (
    <Tooltip label={computer.label} openDelay={150}>
      <VStack spacing={0} align="center" role="img" aria-label={computer.label} opacity={look.isDashed ? 0.5 : 1}>
        <Box
          w="58px"
          h="40px"
          borderRadius="7px"
          borderWidth="1.5px"
          borderStyle={look.isDashed ? 'dashed' : 'solid'}
          borderColor={look.frame}
          bg={look.screen}
          boxShadow={look.glow}
          position="relative"
          overflow="hidden"
        >
          {look.lines && <ScreenLines color={look.lines} isLive={look.isLive} />}
          {look.isDashed && (
            <Center h="full" color="ink.faint">
              <Lock size={12} aria-hidden />
            </Center>
          )}
        </Box>
        <Box w="2px" h="5px" bg={look.frame} opacity={0.6} />
        <Box w="22px" h="2px" borderRadius="full" bg={look.frame} opacity={0.6} />
      </VStack>
    </Tooltip>
  )
}
