/** The MCP Apps version Studio and screens speak. */
export const BRIDGE_PROTOCOL = '2026-01-26'

/** The bridge's methods, between a screen and Studio's page. */
export const BridgeMethod = {
  Initialize: 'ui/initialize',
  Initialized: 'ui/notifications/initialized',
  ContextChanged: 'ui/notifications/host-context-changed',
  /** Studio's API, as the person using the screen. */
  Request: 'studio/request',
  CallTool: 'tools/call',
  Message: 'ui/message',
  SaveState: 'studio/state/set',
  /** Where in the app the screen is, which Studio opens its tab on again. */
  SaveRoute: 'studio/route/set',
  PickCard: 'studio/card',
  /** The screen's notice that one of its overlays (a drawer, a dialog) opened or closed, and in what shade, so Studio
   *  dims the rest of its page the same way. */
  Overlay: 'studio/notifications/overlay',
  /** Studio's notice that the person clicked or pressed Escape on that shade, to close the overlay. */
  DismissOverlay: 'studio/notifications/overlay-dismiss',
  /** The screen's notice of an error it hit: shown on its own error page, or one that took it down, which Studio then
   *  shows in its place. Either way Studio can offer its developer a fix. */
  Error: 'studio/notifications/error',
} as const
