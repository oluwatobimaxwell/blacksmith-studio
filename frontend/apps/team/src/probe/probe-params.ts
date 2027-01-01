import type { ColorMode as ProbeMode } from '@ui-kit/theme'
import { isPersonKey, type PersonKey } from './ledger/people'

/** What the address asks the probe for: which page, in which mode, signed in as whom (`who=nobody` for no one, as the
 *  sign-in pages are seen), the scene it plays, and whether Ledger starts on Flow, as it does unless `flow=0` puts it
 *  in sprints. */
export function probeParams() {
  const params = new URLSearchParams(window.location.search)
  const who = params.get('who') ?? ''
  return {
    viewer: (isPersonKey(who) ? who : 'amara') as PersonKey,
    isSignedOut: who === 'nobody',
    path: params.get('path') ?? '/',
    mode: (params.get('mode') === 'light' ? 'light' : 'dark') as ProbeMode,
    scene: params.get('scene') ?? '',
    isFlow: params.get('flow') !== '0',
  }
}
