'use client'

import { Text } from '@ui-kit/atoms'

/** The name, set huge and faint at the very foot of the page, fading into it. Decoration only. */
export function FooterWordmark() {
  return (
    <Text
      aria-hidden
      mt="xxl"
      mb="-0.18em"
      fontSize={{ base: '76px', md: '148px' }}
      fontWeight={600}
      letterSpacing="-0.065em"
      lineHeight="0.85"
      whiteSpace="nowrap"
      userSelect="none"
      textAlign="center"
      sx={{
        backgroundImage:
          'linear-gradient(180deg, color-mix(in srgb, var(--chakra-colors-ink) 11%, transparent) 0%, transparent 85%)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        color: 'transparent',
      }}
    >
      Blacksmith
    </Text>
  )
}
