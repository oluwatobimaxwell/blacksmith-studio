import { forwardRef } from 'react'
import { Box, type BoxProps } from '@chakra-ui/react'

/** One of the `+` menu's cards: its list, a picker beside it, or the `@` search on its own. */
export const PlusMenuCard = forwardRef<HTMLDivElement, BoxProps>(function PlusMenuCard(props, ref) {
  return (
    <Box
      ref={ref}
      bg="surface.paper"
      border="1px solid"
      borderColor="border"
      borderRadius="xl"
      boxShadow="lg"
      overflow="hidden"
      {...props}
    />
  )
})
