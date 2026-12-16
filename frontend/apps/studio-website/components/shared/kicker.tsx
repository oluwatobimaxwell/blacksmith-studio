'use client'

import { Text, type TextProps } from '@ui-kit/atoms'

/** A few words in small, spaced capitals: where a page sits, or what a post is about. */
export function Kicker(props: TextProps) {
  return (
    <Text
      as="span"
      fontSize="12.5px"
      fontWeight={500}
      letterSpacing="0.14em"
      textTransform="uppercase"
      color="ink.subtle"
      {...props}
    />
  )
}
