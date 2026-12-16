import { createContext, useContext } from 'react'
import type { StudioPreviewSteps } from '../../hooks/use-studio-preview-steps'

/** The chat and its branch, for the cards of getting the work showing in Previews; null outside a studio chat. */
export const PreviewStepsContext = createContext<StudioPreviewSteps | null>(null)

export const usePreviewSteps = () => useContext(PreviewStepsContext)
