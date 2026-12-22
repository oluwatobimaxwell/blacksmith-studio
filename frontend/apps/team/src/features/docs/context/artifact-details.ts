import { createContext } from 'react'

/** An artifact's title and the line its card shows, as its editor holds them, with the way to change them. */
export interface DetailsEdit {
  draft: { title: string; summary: string }
  change: (part: { title?: string; summary?: string }) => void
}

/** What an artifact's editor offers its Details panel to edit; none from a type edited elsewhere. */
export interface ArtifactDetailsHandle {
  edit: DetailsEdit | null
  offerEdit: (edit: DetailsEdit | null) => void
}

export const ArtifactDetailsContext = createContext<ArtifactDetailsHandle | null>(null)
