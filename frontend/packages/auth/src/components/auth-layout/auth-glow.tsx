import { Box } from '@chakra-ui/react'
import { AUTH_GLOW } from './utils/auth-glow'

/** A soft glow behind the top of a centred auth page. Never in the way: it takes no clicks and says nothing. */
export function AuthGlow() {
  return (
    <Box
      position="absolute"
      inset={0}
      pointerEvents="none"
      aria-hidden
      bgImage={AUTH_GLOW.light}
      _dark={{ bgImage: AUTH_GLOW.dark }}
    />
  )
}
