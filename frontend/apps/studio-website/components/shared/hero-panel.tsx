'use client'

import { Box, VStack, type StackProps } from '@chakra-ui/react'
import { COVER_DOTS_STYLE, HERO_SHADE, type Wallpaper } from '@/lib/backdrops'
import { WallpaperFrame } from './wallpaper-frame'

interface Props extends StackProps {
  wallpaper: Wallpaper
}

/** The top of a post's or an episode's page: a wide panel on its wallpaper, a fine dot grid over it and a shade
 *  toward its foot, with its parts stacked on it. */
export function HeroPanel({ wallpaper, children, ...rest }: Props) {
  return (
    <WallpaperFrame as="header" wallpaper={wallpaper} borderRadius="28px" mx={{ base: 0, xl: '-60px' }}>
      <Box position="absolute" inset={0} style={COVER_DOTS_STYLE} opacity={0.6} aria-hidden />
      <Box position="absolute" inset={0} bgImage={HERO_SHADE} aria-hidden />
      <VStack
        position="relative"
        align="stretch"
        spacing={{ base: 'xl', md: 'xxl' }}
        p={{ base: 'lg', md: 'xxl' }}
        color="white"
        {...rest}
      >
        {children}
      </VStack>
    </WallpaperFrame>
  )
}
