import type { FixGroup } from './fix-groups'
import type { FixTab } from './fix-tabs'

export interface OfferedFixActions {
  mute: 'mute' | 'unmute' | null
  /** Whether it offers writing its ticket; one already written is opened from `group.ticket`. */
  createTicket: boolean
}

/** What an opened fix offers, by the tab it was opened from and what the reader may do: muting an open one or opening a
 *  muted one again, its ticket opened if there is one, else written for an open one. Null when it offers none. */
export function fixActions(
  group: FixGroup,
  tab: FixTab,
  may: { mute: boolean; ticket: boolean },
): OfferedFixActions | null {
  const mute: OfferedFixActions['mute'] = !may.mute ? null : tab === 'open' ? 'mute' : tab === 'muted' ? 'unmute' : null
  const createTicket = !group.ticket && tab === 'open' && may.ticket
  return mute || createTicket || group.ticket ? { mute, createTicket } : null
}
