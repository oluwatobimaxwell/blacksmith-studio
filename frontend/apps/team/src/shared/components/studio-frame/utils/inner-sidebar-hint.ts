import type { LiveDotIntent } from '@blacksmith/ui-kit'

/** What is going on in a sidebar row's place, at the end of the row: a dot in the colour of how it stands, grey with
 *  none, pulsing while something works there, and a word or a figure beside it if there is one. */
export interface InnerSidebarHint {
  dot: LiveDotIntent | null
  label?: string
  pulse?: boolean
}
