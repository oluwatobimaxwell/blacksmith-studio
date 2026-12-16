import { Box } from '@chakra-ui/react'

/** No colour: a hollow square crossed through. */
const NONE = 'linear-gradient(to top right, transparent calc(50% - 1px), currentColor 50%, transparent calc(50% + 1px))'

/** A small square of a colour, for colour choices on the bar; crossed through when there is no colour. */
export function ColourSwatch({ colour, size = 14 }: { colour?: string; size?: number }) {
  return (
    <Box
      w={`${size}px`}
      h={`${size}px`}
      flexShrink={0}
      borderRadius="4px"
      borderWidth="1px"
      borderColor="border"
      color="ink.muted"
      bg={colour ?? 'transparent'}
      bgImage={colour ? undefined : NONE}
    />
  )
}
