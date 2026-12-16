import { useArtifactsStore } from './artifacts-store'

/** An artifact's draft, redrawing only whoever reads it, and only as its draft changes; none while nothing is held. */
export function useArtifactDraftOf<D>(id: string): D | undefined {
  return useArtifactsStore((state) => state.entries[id]?.draft as D | undefined)
}
