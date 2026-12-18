import type { AppIcon } from './app-icon'
import type { AppKind } from './app-kind'
import type { AppSection } from './app-section'
import type { BuiltInTab } from './built-in-tab'
import type { StudioKind } from './studio-kind'

/** A tab opened only from somewhere else, never offered by the launcher or the "+" menu. */
export interface HiddenTab {
  label: string
  hint: string
  icon: AppIcon
  builtIn: BuiltInTab
}

/** What an app is and what it adds to Studio, as data Studio reads before any of the app's code runs
 *  (docs/apps-framework.md). Built-in apps are declared the same way; what only they may have sits under `builtIn`. */
export interface AppManifest {
  /** Publisher and name, dotted: `studio.tickets`. */
  id: string
  /** Its tab: what it is called, what it is for on hover, where it sits in the launcher, its icon, and the kinds of
   *  app that may join it. */
  group: { label: string; hint: string; section: AppSection; icon: AppIcon; takes?: readonly AppKind[] }
  /** The kinds of studio it shows in. */
  shows: { in: readonly StudioKind[] }
  adds: {
    tab: { builtIn: BuiltInTab }
    hiddenTabs?: readonly HiddenTab[]
  }
  /** The apps it depends on, by id. */
  needs?: readonly string[]
  /** A suggested shortcut: ⌘ and a letter on a Mac, Ctrl and it on Windows and Linux. The letters leave out the keys a
   *  browser never gives up (T, N, W, Q), editing (A, C, V, X, Z, Y), search (K), saving (S), finding (F, G), and R,
   *  which would stop the page reloading. */
  shortcut?: string
}
