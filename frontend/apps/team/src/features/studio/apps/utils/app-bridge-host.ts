import type { AppApiTarget } from './app-api-request'
import type { HostContext } from '@blacksmith/apps-sdk/protocol'
import type { PickedCard } from './app-card'
import type { AppStateSlot } from './app-view-state'

/** Where an app's messages go: the chat's draft. */
export interface AppWrites {
  appName: string
  draftId: string
}

/** What Studio gives a screen's frame: what it is told and the app it is; where its view is kept, where its messages
 *  go and who takes the card it picks, each only where it may. */
export interface AppBridgeHost {
  context: HostContext
  api: AppApiTarget
  state?: AppStateSlot
  /** Only where its manifest's `calls` let it write in this kind of chat. */
  writes?: AppWrites
  /** Only for a card's picker. */
  onCard?: (picked: PickedCard) => void
  /** Studio's script for picking an element on the screen; only where the person can edit the app. */
  pickScript?: string
  /** Keeps the route the screen is on; only in an app's tab, which opens on it again. */
  keepRoute?: (route: string) => void
}
