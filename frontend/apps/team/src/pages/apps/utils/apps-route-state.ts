import type { OverlayRouteState } from '@blacksmith/common/hooks'

/** What the Apps pages carry from one to the next: the page Apps opened over, and whether an app's page was opened from
 *  the list, so its way back is a step back rather than a new visit. */
export interface AppsRouteState extends OverlayRouteState {
  fromList?: boolean
}
