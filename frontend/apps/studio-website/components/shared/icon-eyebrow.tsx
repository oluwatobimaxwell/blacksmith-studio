'use client'

import { Center, HStack, type StackProps } from '@chakra-ui/react'
import type { LucideIcon } from 'lucide-react'
import { WALLPAPER_STYLE, type Wallpaper } from '@/lib/backdrops'
import { Kicker } from './kicker'

export interface IconEyebrowProps extends StackProps {
  icon: LucideIcon
  text: string
  /** Paints the icon's tile, so the eyebrow carries the colour of the part of the studio it names. */
  wallpaper?: Wallpaper
}

/** Over a heading: the icon of the part of the studio it is about, on a small tile of its wallpaper, and a few words in
 *  capitals. */
export function IconEyebrow({ icon: Icon, text, wallpaper, ...rest }: IconEyebrowProps) {
  return (
    <HStack spacing="sm" {...rest}>
      <Center
        boxSize="30px"
        flexShrink={0}
        borderRadius="9px"
        color={wallpaper ? 'white' : 'ink'}
        bg="surface.raised"
        boxShadow="0 0 0 1px rgba(255,255,255,0.12) inset, 0 6px 18px rgba(0,0,0,0.2)"
        style={wallpaper ? WALLPAPER_STYLE[wallpaper] : undefined}
      >
        <Icon size={16} strokeWidth={1.9} aria-hidden />
      </Center>
      <Kicker>{text}</Kicker>
    </HStack>
  )
}
