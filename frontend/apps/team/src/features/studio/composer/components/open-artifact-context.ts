import { createContext } from 'react'

/** Opens an artifact, by its key, where the studio shows artifacts, its Artifacts tab; absent outside a codebase chat's
 *  studio. */
export const OpenArtifactContext = createContext<((key: string) => void) | null>(null)
