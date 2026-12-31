/** Where an app's tab is drawn: in its pane, or over the whole of Studio's window while it is full screen, on the
 *  canvas apps are given, so nothing of Studio shows round it. */
export const fullScreenBox = (isFullScreen: boolean) =>
  isFullScreen
    ? ({ position: 'fixed', inset: 0, zIndex: 'overlay', bg: 'surface.canvas' } as const)
    : ({ position: 'relative' } as const)
