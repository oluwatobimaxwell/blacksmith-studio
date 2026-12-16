import type { NoteTone } from '../../../../tone-note'

/** The bands a delivery figure is judged against, best first, each with what it is called. */
export const BAND_LADDER: readonly { tone: NoteTone; label: string }[] = [
  { tone: 'success', label: 'Good' },
  { tone: 'warning', label: 'Worth a look' },
  { tone: 'danger', label: 'Trouble' },
]
