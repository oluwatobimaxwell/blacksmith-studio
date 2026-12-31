/** Where a screen is open, as Studio tells it at start and whenever it changes. */
export interface HostContext {
  theme: 'light' | 'dark'
  styles: { variables: Record<string, string> }
  studio: {
    workspaceId: string
    projectId: string
    chat: { kind: 'chat' | 'session' | 'task'; id: string }
    /** The branch the chat works on; '' for none. */
    branch: string
    personId: number | null
  }
}

/** What Studio offers this screen; a call it does not offer is refused. */
export interface HostCapabilities {
  serverTools?: object
  message?: object
  studio: {
    request: boolean
    state: boolean
    /** Whether Studio keeps the screen's route: in an app's tab, not a card's picker, which starts on its own. */
    route?: boolean
    card: boolean
    /** Studio's script for picking an element on the screen, to load: offered only where the person can edit the
     *  app, so they can pick an element to ask the agent about. */
    pick?: string
    /** Whether Studio dims its page around the screen while one of the screen's overlays is open. */
    overlay?: boolean
  }
}

/** Studio's answer to `ui/initialize`. */
export interface HostInitialized {
  protocolVersion: string
  hostInfo: { name: string; version: string }
  hostCapabilities: HostCapabilities
  hostContext: HostContext
  /** The view the screen saved in this chat last time, or null. */
  studio: { state: unknown }
}
