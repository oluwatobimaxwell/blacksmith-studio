'use client'

import { Center, HStack } from '@chakra-ui/react'
import NextLink from 'next/link'
import { Text } from '@ui-kit/atoms'
import type { Way } from '@/data/home/way'

/** A way to use the studio in the rail: its icon, its name, and where it stands, lit when it is open now. */
export function WayRow({ way }: { way: Way }) {
  const Icon = way.icon
  return (
    <HStack as="li" listStyleType="none">
      <HStack as={NextLink} href={way.action.href} spacing="sm" w="full" py="6px" role="group">
        <Center
          boxSize="26px"
          flexShrink={0}
          borderRadius="8px"
          bg={way.isLive ? 'surface.raised' : 'transparent'}
          borderWidth="1px"
          borderColor="border.subtle"
          color={way.isLive ? 'ink' : 'ink.faint'}
        >
          <Icon size={13} strokeWidth={1.8} aria-hidden />
        </Center>
        <Text flex={1} fontSize="13.5px" color={way.isLive ? 'ink' : 'ink.muted'} _groupHover={{ color: 'ink' }}>
          {way.name}
        </Text>
        <Text fontSize="12px" color={way.isLive ? 'ink.subtle' : 'ink.faint'} whiteSpace="nowrap">
          {way.status}
        </Text>
      </HStack>
    </HStack>
  )
}
