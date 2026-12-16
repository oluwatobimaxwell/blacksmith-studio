import { useState, type ReactNode } from 'react'
import { ArtifactBarSlotContext, SetArtifactBarSlotContext } from '../context/artifact-bar-slot'

/** Around an artifact's title bar and its editor: the editor puts its own buttons in the bar. */
export function ArtifactBarProvider({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  return (
    <SetArtifactBarSlotContext.Provider value={setSlot}>
      <ArtifactBarSlotContext.Provider value={slot}>{children}</ArtifactBarSlotContext.Provider>
    </SetArtifactBarSlotContext.Provider>
  )
}
