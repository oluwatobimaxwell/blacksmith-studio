import type { BadgeIntent } from '../../../atoms/badge'
import type { LiveDotIntent } from '../../../atoms/live-dot'

/** The wash behind a chat card's notice, by its intent. */
export const NOTICE_BG: Record<BadgeIntent, string> = {
  primary: 'brand.soft',
  success: 'success.soft',
  warning: 'warning.soft',
  danger: 'danger.soft',
  neutral: 'surface.subtle',
}

/** The notice's dot: amber and pulsing while it waits on the reader. */
export const NOTICE_DOT: Record<BadgeIntent, LiveDotIntent> = {
  primary: 'primary',
  success: 'success',
  warning: 'pending',
  danger: 'danger',
  neutral: 'primary',
}
