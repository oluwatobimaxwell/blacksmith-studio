import { createElement, type ReactNode } from 'react'
import { Link2, Rocket, Trash2 } from 'lucide-react'

export interface PreviewPoint {
  icon: ReactNode
  title: string
  description: string
}

/** What a feature environment does, in the order someone uses one. */
export const PREVIEW_POINTS: readonly PreviewPoint[] = [
  {
    icon: createElement(Rocket, { size: 16, 'aria-hidden': true }),
    title: 'Deploy this branch in one click',
    description: "The app runs as this branch changed it, on its own environment, apart from everyone else's work.",
  },
  {
    icon: createElement(Link2, { size: 16, 'aria-hidden': true }),
    title: 'A link of its own',
    description: 'Click through the change yourself, or send the link to whoever reviews it.',
  },
  {
    icon: createElement(Trash2, { size: 16, 'aria-hidden': true }),
    title: 'Gone when the branch merges',
    description: 'Nothing to tidy up afterwards. The environment is taken down once the work is in.',
  },
]
