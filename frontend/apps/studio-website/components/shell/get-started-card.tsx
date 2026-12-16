'use client'

import { Box, HStack } from '@chakra-ui/react'
import { Button, LiveDot, Text } from '@ui-kit/atoms'
import { ArrowRight } from 'lucide-react'
import { ArrowLink } from '@/components/shared'
import { GET_STARTED_LINK, WAYS_LINK } from '@/lib/nav'
import { Wallpaper, introGlowStyle } from '@/lib/backdrops'
import { RailCard } from './rail-card'

/** The rail's call to action: the cloud is open, the one thing to do, and the other ways to run it. */
export function GetStartedCard() {
  return (
    <RailCard position="relative" overflow="hidden">
      <Box position="absolute" inset={0} pointerEvents="none" style={introGlowStyle(Wallpaper.Violet)} aria-hidden />
      <HStack spacing="xs" position="relative">
        <LiveDot intent="success" size="sm" />
        <Text as="span" fontSize="12.5px" color="ink.muted">
          The cloud is open
        </Text>
      </HStack>
      <Text position="relative" mt="sm" fontSize="17px" fontWeight={500} letterSpacing="-0.02em" lineHeight="1.3">
        Start in the cloud today.
      </Text>
      <Text position="relative" mt="xs" fontSize="13px" lineHeight="1.5" color="ink.muted">
        Or run it yourself, free at launch, or have us set it up for you.
      </Text>
      <Button
        as="a"
        href={GET_STARTED_LINK.href}
        variant="primary"
        position="relative"
        w="full"
        h="38px"
        fontSize="13.5px"
        mt="md"
        borderRadius="full"
        rightIcon={<ArrowRight size={15} aria-hidden />}
      >
        {GET_STARTED_LINK.label}
      </Button>
      <ArrowLink
        href={WAYS_LINK.href}
        position="relative"
        mt="md"
        fontSize="13px"
        color="ink.muted"
        whiteSpace="nowrap"
      >
        {WAYS_LINK.label}
      </ArrowLink>
    </RailCard>
  )
}
