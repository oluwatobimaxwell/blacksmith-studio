import type { RefObject } from 'react'
import type { AppBridgeHost } from './app-bridge-host'

/** The screen an app's frame shows. */
export interface AppScreenFrame {
  src: string
  title: string
  host: AppBridgeHost
}

/** The frame and its loading, for one who picks elements on the screen too. */
export interface AppScreenPicking {
  ref: RefObject<HTMLIFrameElement | null>
  onLoad: () => void
}
