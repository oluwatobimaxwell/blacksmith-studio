import { keyframes } from '@emotion/react'
import { Box, VStack } from '@chakra-ui/react'
import { SCREEN_LINES } from '../utils/computer-look'

const SCROLL = keyframes`
  from { transform: translateY(0); }
  to { transform: translateY(-50%); }
`

/** Lines of code on a computer's screen: still while it waits, scrolling slowly while an agent works in it. */
export function ScreenLines({ color, isLive }: { color: string; isLive: boolean }) {
  const lines = isLive ? [...SCREEN_LINES, ...SCREEN_LINES] : SCREEN_LINES
  return (
    <VStack
      align="start"
      spacing="3px"
      px="6px"
      pt="6px"
      animation={isLive ? `${SCROLL} 3.2s linear infinite` : undefined}
      sx={{ '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }}
    >
      {lines.map((width, index) => (
        <Box key={index} h="2px" w={width} borderRadius="full" bg={color} opacity={isLive ? 0.85 : 0.5} />
      ))}
    </VStack>
  )
}
