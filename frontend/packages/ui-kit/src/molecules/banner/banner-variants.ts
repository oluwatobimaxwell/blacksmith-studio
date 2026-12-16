export type BannerVariant = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'

interface VariantStyle {
  bg: string
  border: string
  iconColor: string
}

/** The colours of each kind of banner: its ground, its line and its icon. */
export const BANNER_VARIANTS: Record<BannerVariant, VariantStyle> = {
  neutral: { bg: 'surface.subtle', border: 'border.subtle', iconColor: 'ink' },
  accent: { bg: 'brand.tint', border: 'brand.line', iconColor: 'brand' },
  success: { bg: 'success.soft', border: 'success.line', iconColor: 'success' },
  warning: { bg: 'warning.soft', border: 'warning.line', iconColor: 'warning' },
  danger: { bg: 'danger.soft', border: 'danger.line', iconColor: 'danger' },
}

/** Most pressing first: what a stack of banners leads with, and the colour its summary takes. */
export const BANNER_URGENCY: BannerVariant[] = ['danger', 'warning', 'accent', 'neutral', 'success']

/** Where a banner of this kind stands in `BANNER_URGENCY`: lower is more pressing. */
export function bannerUrgency(variant: BannerVariant = 'neutral'): number {
  return BANNER_URGENCY.indexOf(variant)
}
