import { useCallback } from 'react'
import { studioActions } from './studio-actions'
import type { StudioView } from './studio-view'
import { useStudioView } from './use-studio-view'

/** One part of how the studio shows a chat, and setting it, as `useState` gives them. */
export function useStudioField<K extends keyof StudioView>(id: string, field: K) {
  const value = useStudioView(id, field)
  const set = useCallback(
    (next: StudioView[K]) => studioActions.update(id, { [field]: next } as Partial<StudioView>),
    [id, field],
  )
  return [value, set] as const
}
