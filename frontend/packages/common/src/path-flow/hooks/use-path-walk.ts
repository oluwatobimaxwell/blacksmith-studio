import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '@chakra-ui/react'
import { useStableCallback } from '../../hooks/use-stable-callback'
import type { PathGraph, StopOnWalk } from '../path-graph'
import { furthestReach } from '../utils/furthest-reach'
import { playSteps, STEP_MS } from '../utils/play-length'
import { walkAt } from '../utils/walk-at'

export interface LitPath {
  stops: Set<string>
  /** What is particular to each stop on the way being walked. */
  at: Record<string, StopOnWalk>
}

/**
 * The walk down a path: one stop more every step, down one way, then the
 * next. `onPlayEnd` is told each time every way has been walked once, for
 * whatever shows the path to move on. All of it lit and still, and never
 * ending, for someone who asked for less motion.
 */
export function usePathWalk({ walks }: PathGraph, onPlayEnd?: () => void): LitPath {
  const reduced = usePrefersReducedMotion()
  const [step, setStep] = useState(0)
  const playEnded = useStableCallback(() => onPlayEnd?.())
  const total = playSteps(walks)

  useEffect(() => {
    if (reduced) return
    const timer = window.setInterval(() => setStep((s) => s + 1), STEP_MS)
    return () => window.clearInterval(timer)
  }, [reduced])

  useEffect(() => {
    if (step > 0 && step % total === 0) playEnded()
  }, [step, total, playEnded])

  if (reduced) {
    return {
      stops: new Set(walks.flatMap((w) => w.stops.flat())),
      at: furthestReach(walks),
    }
  }

  const { walk, reached } = walkAt(walks, step)
  return {
    stops: new Set(walk.stops.slice(0, reached).flat()),
    at: walk.at ?? {},
  }
}
