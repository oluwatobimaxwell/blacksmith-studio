import { Box, type BoxProps } from '@chakra-ui/react'

interface KbdProps extends Omit<BoxProps, 'as'> {
  children: React.ReactNode
}

/**
 * A key cap.
 *
 * Set in the UI font rather than the mono one: JetBrains Mono has no
 * glyph for ⌘, ⇥ or ↵, and the fallback chain does not reliably pick
 * one up either — every keyboard hint in the app rendered a tofu box
 * where the modifier should be.
 */
export function Kbd({ children, ...rest }: KbdProps) {
  return (
    <Box
      as="kbd"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      minW="18px"
      h="18px"
      px="xs"
      fontFamily="body"
      fontSize="10px"
      fontWeight={600}
      color="ink.muted"
      bg="surface.canvas"
      border="1px solid"
      borderColor="border.subtle"
      borderRadius="xs"
      letterSpacing="0"
      lineHeight="1"
      {...rest}
    >
      {children}
    </Box>
  )
}
