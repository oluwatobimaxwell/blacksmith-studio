import type { ColorMode as ProbeMode } from '@ui-kit/theme'
import { isPersonKey, type PersonKey } from './ledger/people'

/** What the address asks the probe for: which page, in which mode, signed in as whom, the scene it plays, and whether
 *  Ledger runs on Flow. */
export function probeParams() {
  const params = new URLSearchParams(window.location.search)
  const who = params.get('who') ?? ''
  return {
    viewer: (isPersonKey(who) ? who : 'amara') as PersonKey,
    path: params.get('path') ?? '/',
    mode: (params.get('mode') === 'light' ? 'light' : 'dark') as ProbeMode,
    scene: params.get('scene') ?? '',
    isFlow: params.get('flow') === '1',
  }
}
