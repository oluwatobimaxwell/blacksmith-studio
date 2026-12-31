import type { StudioView } from '@/stores'
import type { BuiltInPage } from './built-in-page'

/** A tab drawn by Studio's own code. Outside apps cannot have this: their tab body runs in a frame. */
export interface BuiltInTab {
  page: BuiltInPage
  /** For a tab that opens more than once at a time: the fields of the chat's view each tab keeps of its own, and the
   *  one that says what it shows, by which a tab already showing it is found. */
  repeats?: { own: readonly (keyof StudioView)[]; identity: keyof StudioView }
  /** Kept drawn, hidden, while another tab is shown, for a tab that would lose something taken off the page: a frame
   *  that loads again from the start, or edits not yet saved. Only for a tab open once at most. */
  keepsLoaded?: boolean
}
