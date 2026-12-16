import type { AttentionItem } from '../../types'

/** Danger first, otherwise in the order they came. */
export function attentionByUrgency(items: AttentionItem[]): AttentionItem[] {
  return [...items].sort((a, b) => Number(a.tone !== 'danger') - Number(b.tone !== 'danger'))
}
