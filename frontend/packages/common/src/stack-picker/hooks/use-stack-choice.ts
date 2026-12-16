import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ProjectShape, StackOption } from '@blacksmith/api'
import { useScaffoldOptions } from '../../queries/scaffold'
import type { StackAnswer } from '../types'

/** One row of either dropdown, in the shape the server serves. The
 *  blank-valued row is ours: "no half here" is a real answer, and the
 *  one that makes a shape smaller. */
export type StackChoice = StackOption

interface UseStackChoiceOptions {
  /** The shapes this choice is allowed to land on. A road map names
   *  the ones its sprints survive; the empty-repository route allows
   *  all three. */
  offered: ProjectShape[]
  /** Whether "neither half" is an answer. It is on the empty-repo
   *  route, where it means "write nothing, I will start it myself".
   *  It is not on a road map, which has to write something. */
  allowNothing?: boolean
  /** An answer already given, to open on instead of the default.
   *  Null when there is none. Somebody who presses Back, or resumes a
   *  draft tomorrow, has to find the pair they chose rather than the
   *  one we would have suggested — including "neither", which is why
   *  this is a nullable object and not two empty strings. */
  restore?: StackAnswer | null
}

const NONE = ''

/**
 * The two halves of the stack, and the shape they add up to.
 *
 * The shape is not asked for. It is derived: a reader picks a backend
 * and a frontend, and the shape is whichever one has those two halves.
 * That is one question instead of two, and it removes the screen where
 * somebody chose "backend and frontend" and then had to say which
 * backend on the row underneath.
 *
 * Which shapes are on offer is the constraint, and it comes from the
 * server rather than from a rule written twice: each shape says
 * whether it has a backend and whether it has a frontend, and this
 * walks that list. A road map offering only `fullstack` therefore gets
 * two dropdowns with no "none" row in either, without knowing anything
 * about road maps.
 *
 * Choosing a half that would land on a shape nobody offers moves the
 * other half rather than refusing: two dropdowns are a constraint
 * system, and a control that goes dead when you touch it is a control
 * somebody presses twice and then reports as broken.
 */
export function useStackChoice({ offered, allowNothing = false, restore = null }: UseStackChoiceOptions) {
  const { data, isLoading } = useScaffoldOptions()

  const backends = useMemo<StackChoice[]>(() => data?.backend_frameworks ?? [], [data])
  const frontends = useMemo<StackChoice[]>(() => data?.frontend_frameworks ?? [], [data])

  const lands = useCallback(
    (backend: string, frontend: string): ProjectShape | null =>
      offered.find((shape) => shape.has_backend === !!backend && shape.has_frontend === !!frontend) ?? null,
    [offered],
  )

  const isAllowed = useCallback(
    (backend: string, frontend: string) => {
      // Neither half is the one answer no shape claims, so it is
      // decided here rather than looked up.
      if (!backend && !frontend) return allowNothing
      return !!lands(backend, frontend)
    },
    [allowNothing, lands],
  )

  const [pair, setPair] = useState<[string, string]>([NONE, NONE])
  // Whether a person moved either control, as opposed to the seed
  // putting a value there. The two are indistinguishable from the
  // values alone, and a caller that persists the answer has to know
  // which it is holding.
  const [isTouched, setTouched] = useState(false)

  // Seeded once both lists have arrived, from an answer already
  // given if there is one and otherwise from the first shape on
  // offer: that is what the road map assumes, and on the empty-repo
  // route it is the whole product. Re-seeded when the offer changes,
  // because closing one road map and opening another must not carry a
  // choice across from a product it was not made about.
  const seed = restore ? (offered.find((row) => row.value === restore.projectType) ?? null) : offered[0]
  const firstBackend = backends[0]?.value ?? NONE
  const firstFrontend = frontends[0]?.value ?? NONE
  // Keyed on the values rather than the objects they arrived in: a
  // refetch that returns an equal row must not reset a choice
  // somebody has already made.
  const seedValue = seed?.value ?? ''
  const wantsBackend = !!seed?.has_backend
  const wantsFrontend = !!seed?.has_frontend
  // A restored answer names its own backend. An unrestored one takes
  // the first on offer, which is the CLI's own default.
  const seedBackend = restore?.backendFramework || firstBackend
  const seedFrontend = restore?.frontendFramework || firstFrontend
  // `restore` with no shape is the answer that writes nothing, and it
  // is a seed like any other: two empty halves, deliberately.
  const hasSeed = !!seedValue || !!restore
  useEffect(() => {
    if (!hasSeed || !frontends.length) return
    setPair([wantsBackend ? seedBackend : NONE, wantsFrontend ? seedFrontend : NONE])
  }, [hasSeed, seedValue, wantsBackend, wantsFrontend, seedBackend, seedFrontend, frontends.length])

  const [backend, frontend] = pair

  const choose = useCallback(
    (half: 'backend' | 'frontend', value: string) => {
      setTouched(true)
      setPair(([currentBackend, currentFrontend]) => {
        const wanted: [string, string] = half === 'backend' ? [value, currentFrontend] : [currentBackend, value]
        if (isAllowed(wanted[0], wanted[1])) return wanted

        // The other half has to move. It has exactly two states that
        // matter — set or not — so there is one alternative to try.
        const flipped: [string, string] =
          half === 'backend'
            ? [value, currentFrontend ? NONE : firstFrontend]
            : [currentBackend ? NONE : firstBackend, value]
        return isAllowed(flipped[0], flipped[1]) ? flipped : [currentBackend, currentFrontend]
      })
    },
    [isAllowed, firstBackend, firstFrontend],
  )

  // A "none" row is offered only where choosing it leads somewhere:
  // either to a shape on offer, or to writing nothing where that is
  // allowed. Listing it otherwise is a row that undoes itself.
  const withNone = useCallback(
    (rows: StackChoice[], half: 'backend' | 'frontend'): StackChoice[] => {
      const canDrop = half === 'backend' ? isAllowed(NONE, frontend) : isAllowed(backend, NONE)
      if (!canDrop) return rows
      return [
        ...rows,
        {
          value: NONE,
          label: half === 'backend' ? 'No backend' : 'No frontend',
          stack: '',
          blurb: '',
        },
      ]
    },
    [isAllowed, backend, frontend],
  )

  const shape = lands(backend, frontend)

  return {
    isLoading,
    isTouched,
    backendOptions: withNone(backends, 'backend'),
    frontendOptions: withNone(frontends, 'frontend'),
    backend,
    frontend,
    chooseBackend: (value: string) => choose('backend', value),
    chooseFrontend: (value: string) => choose('frontend', value),
    /** The CLI's `--type`, or blank when neither half was picked. */
    projectType: shape?.value ?? '',
    /** The CLI's `--backend`, or blank when there is no backend. */
    backendFramework: backend,
    /** The CLI's `--frontend`, or blank when there is no frontend. */
    frontendFramework: frontend,
    /** What they are getting, in one line, for the summary under the
     *  two controls. Blank when nothing is being written. */
    summary: shape?.label ?? '',
    /** The two halves by name, e.g. "Django + React". */
    stackName: [
      backends.find((row) => row.value === backend)?.label,
      frontends.find((row) => row.value === frontend)?.label,
    ]
      .filter(Boolean)
      .join(' + '),
    stackLine: [
      backends.find((row) => row.value === backend)?.stack,
      frontends.find((row) => row.value === frontend)?.stack,
    ]
      .filter(Boolean)
      .join(' · '),
  }
}
