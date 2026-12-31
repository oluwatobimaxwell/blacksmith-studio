import { Maximize2, Minimize2 } from 'lucide-react'

/** The floating bar's full screen toggle, as it reads in the pane and over the window. */
export const fullScreenToggle = (isFullScreen: boolean) =>
  isFullScreen
    ? { icon: Minimize2, label: 'Exit full screen', tooltip: 'Back to the chat' }
    : { icon: Maximize2, label: 'Full screen', tooltip: 'Show the app over the whole window' }
