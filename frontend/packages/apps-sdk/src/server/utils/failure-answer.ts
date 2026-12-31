import { StudioError } from '../../protocol/studio-error.js'
import { RouteRefusal } from '../route-refusal.js'

/** What the screen is told when answering a request threw: a route's refusal as it said it; Studio's refusal of a call
 *  the app made, with Studio's reason, so the developer sees what to fix (a permission the app lacks, a cap it
 *  reached); anything else only that the app failed, its details staying in the backend's log. Studio refusing the
 *  app's own key, or failing, is the app's backend failing, so 502. */
export function failureAnswer(error: unknown): { status: number; detail: string } {
  if (error instanceof RouteRefusal) return { status: error.status, detail: error.detail }
  if (error instanceof StudioError) {
    const passes = error.status >= 400 && error.status < 500 && error.status !== 401
    return { status: passes ? error.status : 502, detail: error.reason }
  }
  return { status: 500, detail: 'The app failed to answer.' }
}
