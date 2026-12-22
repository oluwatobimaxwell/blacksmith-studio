import type { ReactNode } from 'react'
import { ArtifactDetailsContext } from '../context/artifact-details'
import { useArtifactDetailsHandle } from '../hooks/use-artifact-details-handle'

/** Around an artifact, its editor and its Details panel: the editor offers the panel the title and summary to edit. */
export function ArtifactDetailsProvider({ children }: { children: ReactNode }) {
  return (
    <ArtifactDetailsContext.Provider value={useArtifactDetailsHandle()}>{children}</ArtifactDetailsContext.Provider>
  )
}
