/** How a sidebar card's icon is coloured: the brand's for a plain way in, or by how what it names stands. */
export type CardTone = 'brand' | 'success' | 'warning' | 'danger' | 'neutral'

/** Each tone's icon tile, and the card's edge where the tone is a warning. */
export const CARD_TONES: Record<CardTone, { bg: string; borderColor: string; color: string; edge?: string }> = {
  brand: { bg: 'brand.soft', borderColor: 'brand.line', color: 'brand.text' },
  success: { bg: 'success.soft', borderColor: 'success.line', color: 'success' },
  warning: { bg: 'warning.soft', borderColor: 'warning.line', color: 'warning', edge: 'warning.line' },
  danger: { bg: 'danger.soft', borderColor: 'danger.line', color: 'danger', edge: 'danger.line' },
  neutral: { bg: 'surface.subtle', borderColor: 'border', color: 'ink.muted' },
}
