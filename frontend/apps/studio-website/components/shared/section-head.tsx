'use client'

import { Box } from '@chakra-ui/react'
import { Heading, type HeadingProps } from '@ui-kit/atoms'
import type { ReactNode } from 'react'

export interface SectionHeadProps extends Omit<HeadingProps, 'title'> {
  title: ReactNode
  /** Carries on from the title in a muted tone. */
  tail?: ReactNode
}

/** A section's heading: a large statement, and an optional grey continuation. */
export function SectionHead({ title, tail, ...rest }: SectionHeadProps) {
  return (
    <Heading
      as="h2"
      fontSize={{ base: '30px', md: '40px' }}
      fontWeight={500}
      letterSpacing="-0.035em"
      lineHeight="1.15"
      {...rest}
    >
      {title}
      {tail && (
        <Box as="span" color="ink.muted">
          {' '}
          {tail}
        </Box>
      )}
    </Heading>
  )
}
