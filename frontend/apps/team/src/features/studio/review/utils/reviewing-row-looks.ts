import type { FlexProps } from '@chakra-ui/react'

/** A review on the pull request as a line in the details, lit on hover. */
export const REVIEWING_LINE: FlexProps = {
  px: 'sm',
  py: 'xs',
  mx: '-sm',
  borderRadius: 'md',
  _hover: { bg: 'surface.raised' },
}

/** A review as a card of its own in the chat, as wide as the chat's other cards. */
export const REVIEWING_CARD: FlexProps = {
  w: 'full',
  maxW: '560px',
  px: 'md',
  py: 'sm',
  borderRadius: 'lg',
  borderWidth: '1px',
  borderColor: 'border.subtle',
  bg: 'surface.raised',
  _hover: { borderColor: 'border' },
}
