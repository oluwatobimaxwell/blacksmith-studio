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
 * One slot per project, because a recent is a thing inside one. A
 * shared slot put project A's work at the top of project B's palette,
 * where every row led somewhere the reader had not asked to go.
 */
export function useRecentHits(projectId: string | undefined) {
  const [hits, setHits] = useLocalStorage<RecentHit[]>(projectId ? `${HITS_KEY}:${projectId}` : null, NO_HITS)

  // The slot every project used to share. Nothing reads it now, so
  // dropping it is only about not leaving one project's rows sitting
  // in the browser under a key that says they belong to all of them.
  useEffect(() => {
    try {
      window.localStorage.removeItem(HITS_KEY)
    } catch {
      /* private mode — nothing to clean up anyway */
    }
  }, [])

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
