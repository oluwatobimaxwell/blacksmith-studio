import { useEffect } from 'react'
import type { SetupTarget } from '../utils/setup-target'

/** A set-up goes into the wizard beside the thread as its card comes in, when the target wants it; after that it can
 *  be put back on request, over whatever was changed since. No target, no wizard: the card only shows it. */
export function useSetupCard<T>(target: SetupTarget<T> | null, callId: string, setup: T) {
  useEffect(() => {
    if (target?.shouldApply(callId, setup)) target.apply(callId, setup)
  }, [target, callId])

  return {
    hasTarget: target !== null,
    putBack: () => target?.apply(callId, setup),
  }
}
