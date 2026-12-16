'use client'

import { HStack, VStack } from '@chakra-ui/react'
import NextLink from 'next/link'
import { Text } from '@ui-kit/atoms'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
  href: string
  thumb: ReactNode
  /** A quiet line over the title: "Episode 2 · 2 December 2026". */
  meta: string
  title: string
}

/** One line in a list of posts or episodes, leading to its page: its small cover, a quiet line and its title. */
export function ListRow({ href, thumb, meta, title }: Props) {
  return (
    <HStack
      as={NextLink}
      href={href}
      role="group"
      spacing="md"
      p="sm"
      mx="-sm"
      borderRadius="16px"
      transition="background 160ms ease"
      _hover={{ bg: 'wash' }}
    >
      {thumb}
      <VStack flex={1} minW={0} align="stretch" spacing="2px">
        <Text fontSize="12px" color="ink.faint">
          {meta}
        </Text>
        <Text fontSize="16px" fontWeight={500} color="ink" noOfLines={1}>
          {title}
        </Text>
      </VStack>
      <HStack
        color="ink.faint"
        transition="transform 200ms ease, color 160ms ease"
        _groupHover={{ color: 'ink', transform: 'translateX(3px)' }}
      >
        <ChevronRight size={18} aria-hidden />
      </HStack>
    </HStack>
  )
}
