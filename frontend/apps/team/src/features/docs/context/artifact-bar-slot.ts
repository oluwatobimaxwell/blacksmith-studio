import { createContext } from 'react'

/** Where in its title bar an artifact's editor puts its own buttons; null where the bar has no room for them. */
export const ArtifactBarSlotContext = createContext<HTMLElement | null>(null)

/** How the title bar hands its slot to the editor under it. */
export const SetArtifactBarSlotContext = createContext<(slot: HTMLElement | null) => void>(() => {})
