import { useCallback, useState } from 'react'
import { useSetupState } from '@/api/hooks/instance'
import { CLOSED_RAIL, firstOpenStep, githubReturn, SETUP_STEPS, setupProgress, stepIndex } from '../utils'
import { useSetupCode } from './use-setup-code'

export interface OwnerCredentials {
  email: string
  password: string
}

/** The wizard: the code that opens it, the step on screen, and the owner's sign-in kept for the end. */
export function useInstanceSetup() {
  const { code, remember } = useSetupCode()
  const state = useSetupState(code)
  const stepsDone = state.data?.steps_done ?? []
  const requiredSteps = state.data?.required_steps ?? []
  const [index, setIndex] = useState<number | null>(null)
  const [owner, setOwner] = useState<OwnerCredentials | null>(null)

  // Where to open, once: back on the GitHub step after GitHub, else where setup stopped.
  if (state.data && index === null) {
    setIndex(githubReturn(window.location.search) ? stepIndex('github') : firstOpenStep(stepsDone, requiredSteps))
  }

  const current = index ?? 0
  const reachableIndex = firstOpenStep(stepsDone, requiredSteps)
  const next = useCallback(() => setIndex(Math.min(current + 1, SETUP_STEPS.length - 1)), [current])
  const goTo = useCallback((to: number) => setIndex(Math.max(1, Math.min(to, reachableIndex))), [reachableIndex])
  const isOpen = !!code && state.isSuccess
  // The checks are the first step back can reach: the welcome is done once the code is in.
  const back = current > 1 ? () => goTo(current - 1) : undefined

  return {
    code,
    enterCode: remember,
    isOpen,
    isChecking: !!code && state.isLoading,
    codeError: code && state.isError ? state.errorMessage : null,
    state: state.data,
    index: current,
    step: SETUP_STEPS[current] ?? SETUP_STEPS[0],
    isOptional: !requiredSteps.includes(SETUP_STEPS[current]?.key ?? ''),
    hasTest: !!state.data?.tested_steps.includes(SETUP_STEPS[current]?.key ?? ''),
    rail: isOpen ? { current, stepsDone, requiredSteps, reachableIndex, onSelect: goTo } : CLOSED_RAIL,
    progress: setupProgress(stepsDone),
    next,
    back,
    goTo,
    owner,
    setOwner,
  }
}

export type InstanceSetup = ReturnType<typeof useInstanceSetup>
