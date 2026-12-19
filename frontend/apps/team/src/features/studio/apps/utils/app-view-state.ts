import { formatBytes } from '@blacksmith/ui-kit'
import { studioActions } from '@/stores'
import type { OutsidePage } from '../../screen/utils/studio-pages'

/** The bridge method a screen saves its own view with, to be given it back when it starts again. */
export const APP_STATE_METHOD = 'studio/state/set'

/** The most a screen may keep of its view, as JSON: where it was, not its data. */
export const APP_STATE_BYTES = 16 * 1024

/** Why a view was not kept. */
export const APP_STATE_REFUSED = `A view to save is JSON of up to ${formatBytes(APP_STATE_BYTES)}.`

/** Where a screen's saved view is kept and read back. */
export interface AppStateSlot {
  read: () => unknown
  /** Keeps the view, as `appStateOf` gave it. */
  save: (json: string) => void
}

/** The view a screen asked to save, as JSON, or null where it is not JSON or is past the size. */
export function appStateOf(params: unknown): string | null {
  try {
    const json = JSON.stringify((params as { state?: unknown } | null)?.state ?? null)
    return new TextEncoder().encode(json).byteLength <= APP_STATE_BYTES ? json : null
  } catch {
    return null
  }
}

/** An outside app's tab's saved view, in its chat's view in the studio store, as built-in tabs keep theirs: read when
 *  its screen starts, so it comes back where it was. Saving the same view again writes nothing. */
export function appStateSlot(chatId: string, page: OutsidePage): AppStateSlot {
  return {
    read: () => {
      const json = studioActions.get(chatId).appStates[page]
      return json === undefined ? null : JSON.parse(json)
    },
    save: (json) =>
      studioActions.move(chatId, ({ appStates }) =>
        appStates[page] === json ? {} : { appStates: { ...appStates, [page]: json } },
      ),
  }
}
