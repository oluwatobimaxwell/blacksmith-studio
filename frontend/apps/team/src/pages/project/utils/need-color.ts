import { NEED_LOOK } from './need-look'
import type { NeedItem } from './need-item'

/** The colour a need is drawn in: why it waits, when that has its own colour, otherwise its kind's. */
export function needColor(need: Pick<NeedItem, 'kind' | 'tone'>): string {
  return need.tone ?? NEED_LOOK[need.kind].color
}
