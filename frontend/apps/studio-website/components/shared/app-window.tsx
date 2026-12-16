'use client'

import { Box, type BoxProps } from '@chakra-ui/react'
import { GLASS_PROPS, LIGHT_WINDOW_GLASS } from '@/lib/glass'
import { AppWindowBar } from './app-window-bar'

export interface AppWindowProps extends BoxProps {
  /** The part of the studio the window shows. */
  title: string
}

/** A glass app window over a wallpaper, dark or light as the site is: its bar, then what it holds. */
export function AppWindow({ title, children, sx, ...rest }: AppWindowProps) {
  return (
    <Box
      {...GLASS_PROPS}
      display="flex"
      flexDirection="column"
      borderRadius="14px"
      overflow="hidden"
      sx={{ ...LIGHT_WINDOW_GLASS, ...sx }}
      {...rest}
    >
      <AppWindowBar title={title} />
      {children}
    </Box>
  )
}
