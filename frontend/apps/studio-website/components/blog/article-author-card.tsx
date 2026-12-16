'use client'

import { Box, HStack, Stack, VStack, type BoxProps } from '@chakra-ui/react'
import { IconButton, Text } from '@ui-kit/atoms'
import { ArrowLink, Kicker, MakerPortrait } from '@/components/shared'
import { WhyPart } from '@/data/why/why-part'
import { MAKER } from '@/data/why/maker'
import { cornerGlowStyle, type Wallpaper } from '@/lib/backdrops'
import { Path } from '@/lib/paths'

interface Props extends BoxProps {
  /** The post's wallpaper, whose colour the card is faintly lit with. */
  wallpaper: Wallpaper
}

/** The end of an article: who wrote it, in a line, with where to find them. */
export function ArticleAuthorCard({ wallpaper, ...rest }: Props) {
  return (
    <Box
      maxW="680px"
      borderRadius="20px"
      borderWidth="1px"
      borderColor="border.subtle"
      style={cornerGlowStyle(wallpaper)}
      {...rest}
    >
      <Stack
        direction={{ base: 'column', sm: 'row' }}
        spacing={{ base: 'md', sm: 'lg' }}
        align={{ base: 'flex-start', sm: 'center' }}
        p={{ base: 'lg', md: 'xl' }}
      >
        <MakerPortrait boxSize="64px" borderWidth="2px" borderColor="border.strong" />
        <VStack flex={1} minW={0} align="flex-start" spacing="2px">
          <Kicker fontSize="11px" color="ink.faint">
            Written by
          </Kicker>
          <Text fontSize="17px" fontWeight={500} letterSpacing="-0.01em" color="ink">
            {MAKER.name}
            <Text as="span" ml="sm" fontSize="14px" fontWeight={400} color="ink.muted">
              {MAKER.role}
            </Text>
          </Text>
          <Text mt="xs" fontSize="14.5px" lineHeight="1.55" color="ink.muted">
            {MAKER.bio}
          </Text>
          <ArrowLink href={`${Path.Why}#${WhyPart.Maker}`} mt="sm" fontSize="13.5px" color="ink.subtle">
            Why I built it
          </ArrowLink>
        </VStack>
        <HStack spacing="xs" alignSelf={{ base: 'flex-start', sm: 'flex-start' }}>
          {MAKER.links.map(({ label, href, icon: Icon }) => (
            <IconButton
              key={href}
              as="a"
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={`${MAKER.name} on ${label}`}
              icon={Icon && <Icon size={16} aria-hidden />}
              variant="subtle"
              size="sm"
              borderRadius="full"
              bg="wash.strong"
              _hover={{ bg: 'wash.stronger' }}
            />
          ))}
        </HStack>
      </Stack>
    </Box>
  )
}
