import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'

/** The document's facts under its title, one property a row, set off from the writing below. */
export function DocumentProperties({ children }: { children: ReactNode }) {
  return (
    <Box
      as="dl"
      display="flex"
      flexDirection="column"
      gap="xs"
      mt="lg"
      pb="lg"
      borderBottom="1px solid"
      borderColor="border.subtle"
    >
      {children}
    </Box>
  )
}
