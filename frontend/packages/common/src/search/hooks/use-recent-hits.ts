import { useCallback, useEffect } from 'react'
import { useLocalStorage } from '@blacksmith/ui-kit'
import type { RowHit } from '../types'

const HITS_KEY = 'search:recent-hits'
const HITS_LIMIT = 6

/** Stable, so the hook's cross-tab listener is not rebuilt each render. */
const NO_HITS: RecentHit[] = []

export type RecentHit = Pick<RowHit, 'id' | 'kind' | 'title' | 'trail' | 'avatarUrl'>

/**
 * What the palette shows before a single key is pressed.
 *
 * An empty search box is a dead end — it asks the reader to already
 * know what they want and how it is spelled. Recents turn the same
 * keystroke into a jump list, which is what most opens actually want.
 *
 * Things opened, not queries run: re-typing four characters is
 * cheaper than the row a query chip would cost, and the thing itself
 * is what you were going back for.
 *
 * One slot per person and project: a recent is a thing inside one project, and some, like chats, are the person's own,
 * so another person signing in on the same browser must not see them.
 */
export function useRecentHits(userId: string | undefined, projectId: string | undefined) {
  const [hits, setHits] = useLocalStorage<RecentHit[]>(
    userId && projectId ? `${HITS_KEY}:${userId}:${projectId}` : null,
    NO_HITS,
  )

  // The slots kept before they were each person's own: whose rows they hold is not known, so they go.
  useEffect(() => dropUnownedSlots(), [])

  const rememberHit = useCallback(
    (hit: RowHit) => {
      const entry: RecentHit = {
        id: hit.id,
        kind: hit.kind,
        title: hit.title,
        trail: hit.trail,
        avatarUrl: hit.avatarUrl,
      }
      setHits((prev) => [entry, ...prev.filter((row) => row.id !== hit.id)].slice(0, HITS_LIMIT))
    },
    [setHits],
  )

  const clear = useCallback(() => setHits([]), [setHits])

  return { hits, rememberHit, clear }
}

/** Every recents slot not keyed by a person and a project. */
function dropUnownedSlots() {
  try {
    const keys = Array.from({ length: window.localStorage.length }, (_, at) => window.localStorage.key(at) ?? '')
    keys
      .filter((key) => key === HITS_KEY || (key.startsWith(`${HITS_KEY}:`) && key.split(':').length < 4))
      .forEach((key) => window.localStorage.removeItem(key))
  } catch {
    /* private mode: nothing kept to drop */
  }
}
