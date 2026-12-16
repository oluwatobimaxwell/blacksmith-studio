'use client'

import { Box } from '@chakra-ui/react'
import NextLink from 'next/link'
import { Heading, Text } from '@ui-kit/atoms'
import type { CoverCardProps } from './cover-card'
import { ReadMore } from './read-more'

/** The newest of a list, given the room of a cover story: a wide cover, its title set large, its summary, and the
 *  way in. */
export function FeaturedCoverCard({ href, cover, byline, title, summary, action }: CoverCardProps) {
  return (
    <Box
      as={NextLink}
      href={href}
      display="block"
      role="group"
      borderRadius="20px"
      _focusVisible={{ outline: '2px solid', outlineColor: 'focus.ring', outlineOffset: '4px' }}
      mx={{ base: 0, xl: '-60px' }}
    >
      {cover}
      <Box px={{ base: 0, xl: '60px' }}>
        <Box mt="xl">{byline}</Box>
        <Heading
          as="h2"
          mt="md"
          fontSize={{ base: '28px', md: '40px' }}
          fontWeight={500}
          letterSpacing="-0.035em"
          lineHeight="1.12"
          sx={{ textWrap: 'balance' }}
        >
          {title}
        </Heading>
        <Text mt="md" maxW="620px" fontSize={{ base: '16px', md: '17.5px' }} lineHeight="1.6" color="ink.muted">
          {summary}
        </Text>
        <ReadMore mt="lg">{action}</ReadMore>
      </Box>
    </Box>
  )
}
