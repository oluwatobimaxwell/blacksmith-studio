import { defineStyleConfig } from '@chakra-ui/react'
import { notificationDot, TONE_BG, type NotificationBadgeStyleProps } from '../../components/notification-badge'

const HEIGHT = { sm: '18px', md: '18px', lg: '20px' }

/** A borderless rounded pill with tabular figures, so a column of
 *  counts lines up and a nav row keeps its line. */
const pill = ({ size = 'sm' }: NotificationBadgeStyleProps) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  minW: HEIGHT[size],
  h: HEIGHT[size],
  px: '6px',
  borderRadius: 'full',
  fontSize: size === 'lg' ? '11.5px' : '11px',
  fontWeight: 600,
  lineHeight: 1,
  fontVariantNumeric: 'tabular-nums',
})

/** Every count is a green pill. Tone only changes the dot. */
const tone =
  (name: keyof typeof TONE_BG) =>
  ({ isDot }: NotificationBadgeStyleProps) =>
    isDot ? { bg: TONE_BG[name] } : { bg: 'brand', color: 'brand.contrast' }

export const NotificationBadge = defineStyleConfig({
  baseStyle: (props: NotificationBadgeStyleProps) => (props.isDot ? notificationDot(props) : pill(props)),
  variants: {
    primary: tone('primary'),
    neutral: tone('neutral'),
  },
  defaultProps: { variant: 'primary' },
})
