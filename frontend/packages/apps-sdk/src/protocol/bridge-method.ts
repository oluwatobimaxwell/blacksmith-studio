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
} as const
