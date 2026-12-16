/** What a key does on the Design page, pressed outside a field: back to using the page, pick an element on it, snip
 *  it, or write a note. */
export type DesignKeyAction = 'browse' | 'pick' | 'snip' | 'note'

const DESIGN_KEYS: Record<string, DesignKeyAction> = { v: 'browse', p: 'pick', s: 'snip', n: 'note' }

/** The key's action, any case; none for another key. */
export function designKeyAction(key: string): DesignKeyAction | null {
  return DESIGN_KEYS[key.toLowerCase()] ?? null
}

/** The key shown beside each action on the bar. */
export const DESIGN_KEY_OF: Record<DesignKeyAction, string> = { browse: 'V', pick: 'P', snip: 'S', note: 'N' }
