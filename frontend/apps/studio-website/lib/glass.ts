import type { BoxProps, SystemStyleObject } from '@chakra-ui/react'
import { IN_LIGHT } from './mode-styles'

/** Dark frosted glass for anything that floats over a wallpaper: the hero's tabs, and the placeholder
 *  windows. Dark in either mode, so the kit's parts on it are too. */
export const GLASS_PROPS: BoxProps & { 'data-theme': 'dark' } = {
  'data-theme': 'dark',
  bg: 'rgba(16,16,16,0.64)',
  borderWidth: '1px',
  borderColor: 'whiteAlpha.200',
  backdropFilter: 'blur(16px)',
  boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
  color: 'white',
}

/** An app window's glass in light mode, so the light capture it holds sits in a light window. */
export const LIGHT_WINDOW_GLASS: SystemStyleObject = {
  [IN_LIGHT]: { bg: 'rgba(255,255,255,0.72)', borderColor: 'whiteAlpha.500', color: '#111111' },
}
