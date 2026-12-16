import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'

interface Props {
  /** The screen's width in CSS pixels; none for a desktop, which takes the whole view. */
  widthPx: number | null
  children: ReactNode
}

/** A page at the screen width picked: the whole view for a desktop; a tablet or phone its own width, centred on the
 *  canvas with an edge round it. One tree either way, so what it holds is not mounted again as the width changes. */
export function ScreenFrame({ widthPx, children }: Props) {
  const isNarrow = widthPx !== null
  return (
    <Flex
      flex={1}
      minH={0}
      justify="center"
      bg="surface.subtle"
      p={isNarrow ? 'lg' : 0}
      pb={isNarrow ? '88px' : 0}
      overflow="auto"
      transition="padding 0.25s ease"
    >
      <Box
        position="relative"
        display="flex"
        flexDirection="column"
        w={isNarrow ? `${widthPx}px` : 'full'}
        maxW="full"
        flexShrink={0}
        overflow="hidden"
        borderWidth={isNarrow ? '1px' : 0}
        borderColor="border.subtle"
        borderRadius={isNarrow ? 'lg' : 0}
        boxShadow={isNarrow ? 'lg' : undefined}
        transition="width 0.25s ease, border-radius 0.25s ease"
      >
        {children}
      </Box>
    </Flex>
  )
}
