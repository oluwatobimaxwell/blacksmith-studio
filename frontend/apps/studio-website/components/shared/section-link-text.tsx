'use client'

import { Box } from '@chakra-ui/react'
import NextLink from 'next/link'
import type { SectionLink } from '@/lib/section-link'
import { sectionIcon } from '@/lib/nav'
import { sectionHref } from '@/lib/section-href'

/** A word in running text that leads to another part of the studio, with that part's icon before it. */
export function SectionLinkText({ link }: { link: SectionLink }) {
  const Icon = sectionIcon(link.section)
  return (
    <Box
      as={NextLink}
      href={sectionHref(link.section)}
      color="ink"
      whiteSpace="nowrap"
      textDecoration="underline"
      textDecorationColor="border.strong"
      textUnderlineOffset="4px"
      _hover={{ textDecorationColor: 'ink' }}
    >
      {Icon && (
        <Box as="span" display="inline-block" mr="5px" verticalAlign="-2px" aria-hidden>
          <Icon size={16} strokeWidth={1.75} />
        </Box>
      )}
      {link.label}
    </Box>
  )
}
