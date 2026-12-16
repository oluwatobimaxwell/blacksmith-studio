import { useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArtifactBarSlotContext } from '../context/artifact-bar-slot'

/** An editor's buttons, shown in the title bar over it; nothing where the bar has no slot. */
export function InArtifactBar({ children }: { children: ReactNode }) {
  const slot = useContext(ArtifactBarSlotContext)
  return slot ? createPortal(children, slot) : null
}
