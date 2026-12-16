'use client'

import { Box } from '@chakra-ui/react'
import NextLink from 'next/link'
import { Text } from '@ui-kit/atoms'
import type { ReactNode } from 'react'
import { ReadMore } from './read-more'

export interface CoverCardProps {
  href: string
  cover: ReactNode
  byline: ReactNode
  title: string
  summary: string
  /** The words of the way in: "Read the post". */
  action: string
}

/** A card in a grid: its cover, its byline, title and summary, and the way in. The whole card is the link, and it
 *  answers being pointed at: its cover lifts, its panel lights, its arrow moves on. */
export function CoverCard({ href, cover, byline, title, summary, action }: CoverCardProps) {
  return (
    <Box as="li" listStyleType="none">
      <Box
        as={NextLink}
        href={href}
        display="flex"
        flexDirection="column"
        h="full"
        role="group"
        p="sm"
        m="-sm"
        borderRadius="22px"
        transition="background 200ms ease"
        _hover={{ bg: 'wash' }}
        _focusVisible={{ outline: '2px solid', outlineColor: 'focus.ring', outlineOffset: '2px' }}
      >
        {cover}
        <Box mt="md">{byline}</Box>
        <Text
          mt="sm"
          fontSize={{ base: '19px', md: '20px' }}
          fontWeight={500}
          letterSpacing="-0.02em"
          lineHeight="1.3"
          sx={{ textWrap: 'balance' }}
          transition="color 160ms ease"
          _groupHover={{ color: 'ink' }}
        >
          {title}
        </Text>
        <Text mt="sm" fontSize="14.5px" lineHeight="1.6" color="ink.muted" noOfLines={3}>
          {summary}
        </Text>
        <ReadMore mt="auto" pt="md" fontSize="14px">
          {action}
        </ReadMore>
      </Box>
    </Box>
  )
}
