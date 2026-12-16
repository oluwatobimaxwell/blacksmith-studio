'use client'

import type { BoxProps } from '@chakra-ui/react'
import { Wallpaper } from '@/lib/backdrops'
import { HubDiagram } from './hub-diagram'
import { WallpaperFrame } from './wallpaper-frame'

/** What a self-hosted studio connects to and makes, animated on its wallpaper. Too wide for a phone, so hidden there. */
export function HubDiagramFrame(props: BoxProps) {
  return (
    <WallpaperFrame wallpaper={Wallpaper.Ocean} display={{ base: 'none', md: 'block' }} px="xl" py="xl" {...props}>
      <HubDiagram />
    </WallpaperFrame>
  )
}
