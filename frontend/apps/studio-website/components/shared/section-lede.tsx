'use client'

import { Text, type TextProps } from '@ui-kit/atoms'

/** The paragraph under a section's heading. */
export function SectionLede(props: TextProps) {
  return (
    <Text
      mt="md"
      maxW="620px"
      fontSize={{ base: '16px', md: '17.5px' }}
      lineHeight="1.6"
      color="ink.muted"
      {...props}
    />
  )
}
