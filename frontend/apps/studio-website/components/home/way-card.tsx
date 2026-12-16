'use client'

import { Box, Center, HStack } from '@chakra-ui/react'
import NextLink from 'next/link'
import { LiveDot, Text } from '@ui-kit/atoms'
import { ArrowRight } from 'lucide-react'
import type { Way } from '@/data/home/way'
import { WALLPAPER_STYLE } from '@/lib/backdrops'

/** One way to use the studio: its mark on its wallpaper, where it stands, what it is, and the way in. */
export function WayCard({ way }: { way: Way }) {
  const Icon = way.icon
  const isExternal = way.action.href.startsWith('http')
  return (
    <Box
      as={isExternal ? 'a' : NextLink}
      href={way.action.href}
      role="group"
      display="flex"
      flexDirection="column"
      p="lg"
      bg="surface.paper"
      borderWidth="1px"
      borderColor={way.isLive ? 'border' : 'border.subtle'}
      borderRadius="20px"
      transition="border-color 200ms ease, transform 300ms cubic-bezier(0.2, 0.8, 0.2, 1)"
      _hover={{ borderColor: 'ink.faint', transform: 'translateY(-2px)' }}
    >
      <Center
        boxSize="44px"
        borderRadius="13px"
        color="white"
        boxShadow="0 8px 22px rgba(0,0,0,0.4)"
        style={WALLPAPER_STYLE[way.wallpaper]}
      >
        <Icon size={20} strokeWidth={1.7} aria-hidden />
      </Center>
      <HStack mt="lg" spacing="sm">
        <Text fontSize="19px" fontWeight={500} letterSpacing="-0.02em">
          {way.name}
        </Text>
        <HStack spacing="6px">
          {way.isLive && <LiveDot intent="success" size="sm" />}
          <Text as="span" fontSize="12.5px" color={way.isLive ? 'ink.subtle' : 'ink.faint'}>
            {way.status}
          </Text>
        </HStack>
      </HStack>
      <Text mt="sm" flex={1} fontSize="14.5px" lineHeight="1.6" color="ink.muted">
        {way.body}
      </Text>
      <HStack
        mt="lg"
        spacing="xs"
        fontSize="14.5px"
        fontWeight={500}
        transition="gap 200ms ease"
        _groupHover={{ gap: '10px' }}
      >
        <Text as="span" fontSize="inherit">
          {way.action.label}
        </Text>
        <ArrowRight size={15} aria-hidden />
      </HStack>
    </Box>
  )
}
