'use client'

import { Box, type BoxProps } from '@chakra-ui/react'
import { MoveHorizontal } from 'lucide-react'
import type { ComponentType } from 'react'
import { Text } from '@ui-kit/atoms'
import { GlassPill, HubDiagram, WallpaperFrame } from '@/components/shared'
import { PostDiagram } from '@/data/blog/post'
import type { Wallpaper } from '@/lib/backdrops'
import { ArchiveStreamDiagram } from './diagrams/archive-stream-diagram'
import { BaseStartDiagram } from './diagrams/base-start-diagram'
import { BoxLifecycleDiagram } from './diagrams/box-lifecycle-diagram'
import { BoxVolumeDiagram } from './diagrams/box-volume-diagram'
import { BurstsDiagram } from './diagrams/bursts-diagram'
import { ColdStartDiagram } from './diagrams/cold-start-diagram'
import { KeysDiagram } from './diagrams/keys-diagram'
import { SystemMapDiagram } from './diagrams/system-map-diagram'
import { TicketRoutesDiagram } from './diagrams/ticket-routes-diagram'
import { ToolchainsDiagram } from './diagrams/toolchains-diagram'

const DIAGRAMS: Record<PostDiagram, ComponentType> = {
  [PostDiagram.Keys]: KeysDiagram,
  [PostDiagram.TicketRoutes]: TicketRoutesDiagram,
  [PostDiagram.SelfHost]: HubDiagram,
  [PostDiagram.SystemMap]: SystemMapDiagram,
  [PostDiagram.BoxLifecycle]: BoxLifecycleDiagram,
  [PostDiagram.ColdStart]: ColdStartDiagram,
  [PostDiagram.Bursts]: BurstsDiagram,
  [PostDiagram.BoxVolume]: BoxVolumeDiagram,
  [PostDiagram.ArchiveStream]: ArchiveStreamDiagram,
  [PostDiagram.BaseStart]: BaseStartDiagram,
  [PostDiagram.Toolchains]: ToolchainsDiagram,
}

/** Narrower than this, the diagram scrolls sideways rather than shrinking its words past reading. */
const DIAGRAM_MIN_WIDTH = '640px'

interface Props extends BoxProps {
  diagram: PostDiagram
  wallpaper: Wallpaper
  /** The industry's name for what it shows, under it. */
  caption: string
}

/** A post's diagram, animated on the post's wallpaper, with the pattern it shows named under it. */
export function PostDiagramFrame({ diagram, wallpaper, caption, ...rest }: Props) {
  const Diagram = DIAGRAMS[diagram]
  return (
    <WallpaperFrame as="figure" wallpaper={wallpaper} borderRadius="24px" mx={{ base: 0, xl: '-60px' }} {...rest}>
      <Box display={{ base: 'block', md: 'none' }} px="md" pt="md">
        <GlassPill display="inline-flex" spacing="6px" h="28px" px="10px" fontSize="12.5px">
          <MoveHorizontal size={14} aria-hidden />
          <Text as="span" color="inherit">
            Swipe to see all of it
          </Text>
        </GlassPill>
      </Box>
      <Box overflowX="auto" px={{ base: 'md', md: 'xl' }} py={{ base: 'lg', md: 'xl' }}>
        <Box minW={DIAGRAM_MIN_WIDTH}>
          <Diagram />
        </Box>
      </Box>
      <Text
        as="figcaption"
        px={{ base: 'md', md: 'xl' }}
        pb={{ base: 'lg', md: 'xl' }}
        maxW="720px"
        fontSize={{ base: '14px', md: '15px' }}
        lineHeight="1.6"
        color="whiteAlpha.800"
      >
        {caption}
      </Text>
    </WallpaperFrame>
  )
}
