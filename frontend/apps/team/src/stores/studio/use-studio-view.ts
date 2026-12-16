import { EMPTY_STUDIO_VIEW, type StudioView } from './studio-view'
import { useStudioStore } from './studio-store'

/** One part of how the studio shows a chat, redrawing whoever reads it only as that part changes. */
export function useStudioView<K extends keyof StudioView>(id: string, field: K): StudioView[K] {
  return useStudioStore((state) => (state.views[id]?.[field] as StudioView[K] | undefined) ?? EMPTY_STUDIO_VIEW[field])
}
