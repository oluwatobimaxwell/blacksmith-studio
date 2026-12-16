import { takeLegacyKeys } from '../persistence'
import { STUDIO_KEY } from './studio-key'
import type { StudioView } from './studio-view'
import { viewFromAddress } from './view-from-address'

/** Views were once kept one key a chat, as `studio:view:<chat id>` holding its tab and the rest of its address. */
const LEGACY_KEY = /^studio:view:(.+)$/

/** The views kept the old way, by chat, to carry into the studio store once. */
export function takeLegacyViews(): Record<string, Partial<StudioView>> {
  return takeLegacyKeys(STUDIO_KEY, LEGACY_KEY, (raw) => {
    const kept = JSON.parse(raw || 'null') as { view?: string | null; query?: string } | null
    return kept ? viewFromAddress(kept.view ?? undefined, new URLSearchParams(kept.query ?? '')) : null
  })
}
