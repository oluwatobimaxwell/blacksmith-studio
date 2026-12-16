import type { BadgeIntent } from '../../../atoms/badge'

/** The colour a chat card's status is drawn in, by its intent. */
export const STATUS_COLOR: Record<BadgeIntent, string> = {
  primary: 'brand.text',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  neutral: 'ink.faint',
}
