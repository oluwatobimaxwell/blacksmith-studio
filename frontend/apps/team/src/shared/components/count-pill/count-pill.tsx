import { Box } from '@chakra-ui/react'

/** How many there are, as a small pill in the colour of what it sits in, so it dims with it. Nothing at nought. A span,
 *  so it sits inside a button's or a tab's label. */
export function CountPill({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <Box
      as="span"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      minW="17px"
      h="16px"
      px="xs"
      borderRadius="pill"
      bg="surface.subtle"
      color="inherit"
      fontFamily="mono"
      fontSize="10px"
      fontWeight={600}
      letterSpacing="0"
      lineHeight="1"
      opacity={0.85}
    >
      {count}
    </Box>
  )
}
