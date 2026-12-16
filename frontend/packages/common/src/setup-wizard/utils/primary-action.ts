import type { SetupState } from '../types'

export interface PrimaryAction {
  label: string
  variant?: 'primary' | 'subtle'
  isDisabled?: boolean
  isLoading?: boolean
  /** Submits this form rather than calling `onClick`. */
  form?: string
  onClick?: () => void
}

interface Input {
  state: SetupState
  canContinue: boolean
  isCreating: boolean
  isAttaching: boolean
  isReady: boolean
  repoForm: { canSubmit: boolean; isPending: boolean }
  createRepoFormId: string
  /** What leaving setup says, where it leads somewhere other than the EM. */
  finishLabels?: FinishLabels
  onNext: () => void
  onCreate: () => void
  onFinish: (isReady: boolean) => void
}

type RepoForm = { canSubmit: boolean; isPending: boolean }

/** Submitting the new repository's form. */
export function createRepoAction(label: string, formId: string, repoForm: RepoForm): PrimaryAction {
  return { label, form: formId, isDisabled: !repoForm.canSubmit, isLoading: repoForm.isPending }
}

/** Creating the project once everything it asks is answered. */
export function createProjectAction(canCreate: boolean, isCreating: boolean, onCreate: () => void): PrimaryAction {
  return { label: 'Create project', onClick: onCreate, isDisabled: !canCreate, isLoading: isCreating }
}

interface FinishLabels {
  ready: string
  waiting: string
}

const MEET_THE_EM: FinishLabels = { ready: 'Meet your EM', waiting: 'Carry on without waiting' }

/** Leaving setup: on, once ready, or without waiting, in the words of where it leads. */
export function finishAction(
  isReady: boolean,
  onFinish: (isReady: boolean) => void,
  { labels = MEET_THE_EM, isLoading = false }: { labels?: FinishLabels; isLoading?: boolean } = {},
): PrimaryAction {
  return isReady
    ? { label: labels.ready, onClick: () => onFinish(true), isLoading }
    : { label: labels.waiting, variant: 'subtle', onClick: () => onFinish(false), isLoading }
}

/** The footer's one button, or none where picking on the step answers it. */
export function primaryAction(input: Input): PrimaryAction | null {
  const { state } = input
  switch (state.step) {
    case 'repo':
      if (state.path !== 'existing' && !state.repoFullName) {
        const label = state.path === 'product' || state.path === 'program' ? 'Create and continue' : 'Create repository'
        return createRepoAction(label, input.createRepoFormId, input.repoForm)
      }
      return { label: 'Continue', onClick: input.onNext, isDisabled: !input.canContinue, isLoading: input.isAttaching }

    case 'goal':
      return createProjectAction(input.canContinue, input.isCreating, input.onCreate)

    case 'setup':
      return finishAction(input.isReady, input.onFinish, { labels: input.finishLabels })

    default:
      return null
  }
}
