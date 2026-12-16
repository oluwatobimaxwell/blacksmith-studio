'use client'

import { Box, Center, HStack } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { ArrowDown } from 'lucide-react'
import type { Benefit } from '@/data/why/benefit'
import { WALLPAPER_STYLE } from '@/lib/backdrops'

/** One thing a team gets, at a glance: its mark on its wallpaper, what it is in a line, and the way down to more. */
export function BenefitCard({ benefit }: { benefit: Benefit }) {
  const Icon = benefit.icon
  return (
    <Box
      as="a"
      href={`#${benefit.part}`}
      role="group"
      display="flex"
      flexDirection="column"
      textAlign="left"
      p="lg"
      bg="surface.paper"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="20px"
      transition="border-color 200ms ease, transform 300ms cubic-bezier(0.2, 0.8, 0.2, 1)"
      _hover={{ borderColor: 'ink.faint', transform: 'translateY(-2px)' }}
    >
      <Center
        boxSize="40px"
        borderRadius="12px"
        color="white"
        boxShadow="0 8px 22px rgba(0,0,0,0.4)"
        style={WALLPAPER_STYLE[benefit.wallpaper]}
      >
        <Icon size={18} strokeWidth={1.7} aria-hidden />
      </Center>
      <Text mt="lg" fontSize="17px" fontWeight={500} letterSpacing="-0.02em">
        {benefit.title}
      </Text>
      <Text mt="xs" flex={1} fontSize="14px" lineHeight="1.55" color="ink.muted">
        {benefit.body}
      </Text>
      <HStack
        mt="md"
        spacing="xs"
        fontSize="13.5px"
        color="ink.subtle"
        transition="gap 200ms ease"
        _groupHover={{ gap: '10px', color: 'ink.text' }}
      >
        <Text as="span" fontSize="inherit" color="inherit">
          Read more
        </Text>
        <ArrowDown size={14} aria-hidden />
      </HStack>
    </Box>
  )
}
