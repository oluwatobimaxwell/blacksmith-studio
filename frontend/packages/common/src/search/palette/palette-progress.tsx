import { Box } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'

const sweep = keyframes({
  '0%': { transform: 'translateX(-100%)' },
  '100%': { transform: 'translateX(300%)' },
})

/**
 * A hairline instead of a spinner.
 *
 * The results underneath stay on screen while the next set resolves,
 * so a spinner would be claiming the panel is empty when it is not.
 * A 1px sweep says "still working" without taking anything away.
 */
export function PaletteProgress({ isActive }: { isActive: boolean }) {
  return (
    <Box position="relative" h="1px" flexShrink={0} overflow="hidden">
      {isActive && (
        <Box
          position="absolute"
          inset="0 auto 0 0"
          w="33%"
          bg="accent"
          opacity={0.7}
          animation={`${sweep} 0.9s ease-in-out infinite`}
        />
      )}
    </Box>
  )
}
