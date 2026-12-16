'use client'

import { Box } from '@chakra-ui/react'
import { Heading, Text } from '@ui-kit/atoms'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { introGlowStyle, type Wallpaper } from '@/lib/backdrops'
import { StartActions } from '../start-actions'
import { IconEyebrow } from '../icon-eyebrow'

export interface PageIntroProps {
  title: string
  lede: string
  /** Where the page sits, over the headline, with its icon. */
  eyebrow?: { icon: LucideIcon; text: string }
  /** Tints the eyebrow's tile and the light over the page to match its pictures. */
  wallpaper?: Wallpaper
  /** Get started and the ways to run it under the lede. Off where they would pull away from the page's own content. */
  hasActions?: boolean
  /** The page's picture, under the ways on. */
  children?: ReactNode
}

/** How every page opens: where it sits, its headline and what it does, centred under a light of its colour, then the
 *  ways on and the page's picture. */
export function PageIntro({ title, lede, eyebrow, wallpaper, hasActions = true, children }: PageIntroProps) {
  return (
    <Box
      as="section"
      position="relative"
      pt={{ base: 'xxl', md: '96px' }}
      pb={{ base: 'xxl', md: 'xxxl' }}
      textAlign="center"
    >
      <Box
        position="absolute"
        top={0}
        bottom="35%"
        left="-45%"
        right="-45%"
        pointerEvents="none"
        style={introGlowStyle(wallpaper)}
        aria-hidden
      />
      <Box position="relative">
        {eyebrow && <IconEyebrow icon={eyebrow.icon} text={eyebrow.text} wallpaper={wallpaper} justify="center" />}
        <Heading
          as="h1"
          maxW="820px"
          mx="auto"
          mt={eyebrow ? 'lg' : 0}
          fontSize={{ base: '38px', md: '60px' }}
          fontWeight={500}
          letterSpacing="-0.045em"
          lineHeight="1.04"
          sx={{ textWrap: 'balance' }}
        >
          {title}
        </Heading>
        <Text
          maxW="600px"
          mx="auto"
          mt="lg"
          fontSize={{ base: '16px', md: '18.5px' }}
          lineHeight="1.6"
          color="ink.muted"
          sx={{ textWrap: 'pretty' }}
        >
          {lede}
        </Text>
        {hasActions && (
          <StartActions direction={{ base: 'column', sm: 'row' }} justify="center" align="center" mt="xl" />
        )}
        {children && (
          <Box mt={{ base: 'xxl', md: '64px' }} textAlign="left">
            {children}
          </Box>
        )}
      </Box>
    </Box>
  )
}
