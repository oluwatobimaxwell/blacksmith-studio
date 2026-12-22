import { useMemo, useState } from 'react'
import type { ArtifactDetailsHandle, DetailsEdit } from '../context/artifact-details'

/** The edit an artifact's editor offers its Details panel. */
export function useArtifactDetailsHandle(): ArtifactDetailsHandle {
  const [edit, offerEdit] = useState<DetailsEdit | null>(null)
  return useMemo(() => ({ edit, offerEdit }), [edit])
}
