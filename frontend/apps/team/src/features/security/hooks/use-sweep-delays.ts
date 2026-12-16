import { useMemo } from 'react'
import { sweepDelays } from '../utils'

/** The animation delays that keep something at `angle` in step with a sweep of `seconds` a turn, taken again only when
 *  the turn's length changes. */
export function useSweepDelays(angle: number, seconds: number) {
  return useMemo(() => sweepDelays(angle, Date.now(), seconds), [angle, seconds])
}
