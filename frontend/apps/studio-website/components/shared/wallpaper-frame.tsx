'use client'

import { Box, type BoxProps } from '@chakra-ui/react'
import { WALLPAPER_STYLE, type Wallpaper } from '@/lib/backdrops'

export interface WallpaperFrameProps extends BoxProps {
  wallpaper: Wallpaper
}

/** A rounded frame on a coloured wallpaper, like a desktop behind an app's window. Dark inside in either mode, as the
 *  wallpapers are. */
export function WallpaperFrame({ wallpaper, children, ...rest }: WallpaperFrameProps) {
  return (
    <Box
      data-theme="dark"
      position="relative"
      overflow="hidden"
      borderRadius="20px"
      boxShadow="0 0 0 1px rgba(255,255,255,0.06), 0 30px 80px -30px rgba(0,0,0,0.8)"
      transition="background 400ms ease"
      style={WALLPAPER_STYLE[wallpaper]}
      {...rest}
    >
      {children}
    </Box>
  )
}
