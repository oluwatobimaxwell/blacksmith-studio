'use client'

import { HStack } from '@chakra-ui/react'
import NextLink from 'next/link'
import { StudioMark, Text } from '@ui-kit/atoms'
import { Path } from '@/lib/paths'
import { SITE_NAME } from '@/lib/site-meta'

/** The mark and the name, the way home. */
export function SiteBrand() {
  return (
    <HStack as={NextLink} href={Path.Home} spacing="sm" aria-label={`${SITE_NAME}, home`} _hover={{ opacity: 0.85 }}>
      <StudioMark size="sm" />
      <Text as="span" fontSize="15px" fontWeight={500} letterSpacing="-0.01em">
        {SITE_NAME}
      </Text>
    </HStack>
  )
}
