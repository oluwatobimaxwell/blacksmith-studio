import { defineStyleConfig, type StyleFunctionProps } from '@chakra-ui/react'

/** What `NotificationBadge` hands its style config besides tone and size. */
export interface NotificationBadgeStyleProps extends Partial<StyleFunctionProps> {
  /** Nothing to print: the bare dot. */
  isDot?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export const TONE_BG = { primary: 'accent', neutral: 'ink.subtle' }

const DOT_DIM = { sm: '6px', md: '7px', lg: '8px' }
const PILL_HEIGHT = { sm: '14px', md: '16px', lg: '18px' }
const PILL_FONT = { sm: '9.5px', md: '10px', lg: '11px' }
const PILL_PADDING = { sm: '4px', md: '5px', lg: '6px' }

/** The dot every theme shares. */
export const notificationDot = ({ size = 'sm' }: NotificationBadgeStyleProps) => ({
  display: 'inline-block',
  flexShrink: 0,
  w: DOT_DIM[size],
  h: DOT_DIM[size],
  borderRadius: 'full',
})

const pill = ({ size = 'sm' }: NotificationBadgeStyleProps) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  minW: PILL_HEIGHT[size],
  h: PILL_HEIGHT[size],
  px: PILL_PADDING[size],
  borderRadius: 'full',
  fontSize: PILL_FONT[size],
  fontWeight: 'bold',
  lineHeight: 1,
  letterSpacing: '0.01em',
})

// Both tones flip with the mode, so the text flips the other way.
const tone =
  (bg: string) =>
  ({ isDot }: NotificationBadgeStyleProps) =>
    isDot ? { bg } : { bg, color: 'white', _dark: { color: 'slate.900' } }

/** The kit `NotificationBadge`: `variant` is its tone. */
export const NotificationBadge = defineStyleConfig({
  baseStyle: (props: NotificationBadgeStyleProps) => (props.isDot ? notificationDot(props) : pill(props)),
  variants: {
    primary: tone(TONE_BG.primary),
    neutral: tone(TONE_BG.neutral),
  },
  defaultProps: { variant: 'primary' },
})
