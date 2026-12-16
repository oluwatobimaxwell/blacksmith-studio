import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { TourContext, type ActiveTour, type TourApi } from './tour-context'
import { TourHost } from './tour-host'
import type { TourDefinition, TourProgress, TourProgressStore } from './types'

interface TourProviderProps {
  /** Every tour this app knows. Pure data — an array of steps and the
   *  anchors they point at. */
  tours: TourDefinition[]
  /** Where progress is kept. See `TourProgressStore`. */
  store: TourProgressStore
  children: ReactNode
}

/**
 * The engine: which step is showing, and what has been seen.
 *
 * It knows nothing about any particular tour. Steps arrive as data,
 * progress goes through an injected store, and the only thing it
 * decides is the sequence — which is exactly the part no library gets
 * right for a tour that crosses routes.
 *
 * Progress is read the first time a tour is asked about rather than on
 * mount. This wraps every page of a workspace and most of them never
 * start one, so a read on mount would have every page pay a request to
 * learn that a tour was finished months ago. Once read it is held in
 * memory, and every write goes to the store as it happens, so a tab
 * closed mid-tour resumes where it stopped.
 */
export function TourProvider({ tours, store, children }: TourProviderProps) {
  const navigate = useNavigate()
  const [progress, setProgress] = useState<TourProgress[]>([])
  const [isReady, setReady] = useState(false)
  // The direction travelled matters once a step can be missing: a
  // reader going back over a control that is no longer rendered has
  // to keep going back, or the tour bounces them forward into the
  // step they just left.
  const [active, setActive] = useState<{ key: string; index: number; isGoingBack: boolean } | null>(null)

  // Read by the deferred start, which runs after an await and so
  // cannot see either through a closure.
  const progressRef = useRef(progress)
  progressRef.current = progress
  const activeRef = useRef(active)
  activeRef.current = active

  const loading = useRef<Promise<void> | null>(null)
  const ensureLoaded = useCallback(() => {
    if (!loading.current) {
      loading.current = Promise.resolve(store.load())
        .then((rows) => {
          progressRef.current = rows
          setProgress(rows)
        })
        .catch(() => {
          // Nothing seen is the safe read: worst case somebody is
          // shown a tour again. Refusing to run because a fetch failed
          // is the worse failure.
        })
        .finally(() => setReady(true))
    }
    return loading.current
  }, [store])

  const byKey = useMemo(() => new Map(tours.map((tour) => [tour.key, tour])), [tours])

  const write = useCallback(
    (row: TourProgress) => {
      setProgress((rows) => [...rows.filter((existing) => existing.tourKey !== row.tourKey), row])
      Promise.resolve(store.save(row)).catch(() => {
        // A bookmark that did not save is a tour somebody may see
        // twice. It is not a reason to interrupt the one they are
        // reading now.
      })
    },
    [store],
  )

  /** Finished or skipped. False for a tour nobody has touched, and
   *  for one whose progress has not been read yet — deciding whether
   *  to start is `startIfUnseen`'s job, and it waits for the read. */
  const isDone = useCallback(
    (tourKey: string) => !!progress.find((row) => row.tourKey === tourKey)?.endedBy,
    [progress],
  )

  const start = useCallback(
    (tourKey: string, fromStep = 0) => {
      const tour = byKey.get(tourKey)
      if (!tour || tour.steps.length === 0) return
      setActive({
        key: tourKey,
        index: Math.min(fromStep, tour.steps.length - 1),
        isGoingBack: false,
      })
    },
    [byKey],
  )

  const startIfUnseen = useCallback(
    (tourKey: string) => {
      ensureLoaded().then(() => {
        // One at a time. Two tours firing on one screen is two cards
        // over each other and neither making sense.
        if (activeRef.current) return
        const saved = progressRef.current.find((row) => row.tourKey === tourKey)
        if (saved?.endedBy) return
        start(tourKey, saved?.stepIndex ?? 0)
      })
    },
    [ensureLoaded, start],
  )

  const end = useCallback(
    (endedBy: 'finished' | 'skipped') => {
      if (!active) return
      write({ tourKey: active.key, stepIndex: active.index, endedBy })
      setActive(null)
    },
    [active, write],
  )

  const move = useCallback(
    (isGoingBack: boolean) => {
      if (!active) return
      const tour = byKey.get(active.key)
      if (!tour) return

      const index = active.index + (isGoingBack ? -1 : 1)
      if (index < 0) {
        // Nothing behind the first step. Pressing Back there does
        // nothing rather than closing the tour, which is what a
        // reader expects from a control that is simply the way back.
        return
      }
      if (index >= tour.steps.length) {
        end('finished')
        return
      }
      setActive({ key: active.key, index, isGoingBack })
      write({ tourKey: active.key, stepIndex: index })
    },
    [active, byKey, end, write],
  )

  const next = useCallback(() => move(false), [move])
  const back = useCallback(() => move(true), [move])

  /**
   * The step has nothing to point at. Keep going the way they were
   * going, and turn around at the start rather than sitting on a
   * card nobody can see: a first step whose anchor has gone would
   * otherwise leave the tour showing nothing at all.
   */
  const skipMissing = useCallback(() => {
    if (!active) return
    move(active.isGoingBack && active.index > 0)
  }, [active, move])

  const skip = useCallback(() => end('skipped'), [end])

  const activeTour: ActiveTour | null = useMemo(() => {
    if (!active) return null
    const tour = byKey.get(active.key)
    const step = tour?.steps[active.index]
    if (!tour || !step) return null
    return {
      tour,
      step,
      stepIndex: active.index,
      total: tour.steps.length,
      canGoBack: active.index > 0,
    }
  }, [active, byKey])

  // Steps can live on another page. Navigation happens here rather
  // than in the host so it fires once per step, not once per render
  // of whatever is drawing the card.
  const navigatedFor = useRef<string | null>(null)
  useEffect(() => {
    if (!activeTour?.step.to) return
    const token = `${activeTour.tour.key}:${activeTour.stepIndex}`
    if (navigatedFor.current === token) return
    navigatedFor.current = token
    navigate(activeTour.step.to)
  }, [activeTour, navigate])

  const api: TourApi = useMemo(
    () => ({
      active: activeTour,
      start: (tourKey: string) => start(tourKey, 0),
      startIfUnseen,
      next,
      back,
      skip,
      isDone,
      isReady,
    }),
    [activeTour, back, isDone, isReady, next, skip, start, startIfUnseen],
  )

  return (
    <TourContext.Provider value={api}>
      {children}
      <TourHost active={activeTour} onNext={next} onBack={back} onSkip={skip} onAnchorMissing={skipMissing} />
    </TourContext.Provider>
  )
}
