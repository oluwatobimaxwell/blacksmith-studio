import { SignInMethodEnum, type SetupReview, type StepValue } from '@blacksmith/api'
import { checkSummary } from './check-summary'
import { SETUP_STEPS, type SetupStepKey } from './setup-steps'

export type ReviewState = 'done' | 'missing' | 'skipped'

export interface ReviewStep {
  key: SetupStepKey
  index: number
  state: ReviewState
  /** What the step holds, in a few words. */
  summary: string
}

const valueOf = (rows: StepValue[] | undefined, name: string) => rows?.find((row) => row.name === name && row.is_set)

/** Firebase's project, or that people sign in with accounts on this Studio. */
const signInSummary = (rows: StepValue[] | undefined) =>
  valueOf(rows, 'SIGN_IN_METHOD')?.value === SignInMethodEnum.FIREBASE
    ? (valueOf(rows, 'FIREBASE_PROJECT_ID')?.value ?? 'Firebase')
    : 'Accounts on this Studio'

/** What each step holds, in a few words, when it is done. */
function summaryOf(key: SetupStepKey, review: SetupReview): string {
  const rows = review.steps[key]
  switch (key) {
    case 'checks':
      return checkSummary(review.checks).split('.')[0] ?? ''
    case 'address':
      return valueOf(rows, 'TEAM_APP_URL')?.value ?? ''
    case 'storage':
      return valueOf(rows, 'AWS_STORAGE_BUCKET_NAME')?.value ?? ''
    case 'sign_in':
      return signInSummary(rows)
    case 'owner':
      return review.owner_email
    case 'ai':
      return (rows ?? []).filter((row) => row.is_set).length > 1 ? 'DeepSeek and more' : 'DeepSeek'
    case 'github':
      return valueOf(rows, 'GITHUB_APP_SLUG')?.value ?? ''
    case 'email':
      return valueOf(rows, 'DEFAULT_FROM_EMAIL')?.value ?? ''
    case 'errors':
      return 'Sentry'
    case 'workspace':
      return review.workspace_name
    default:
      return ''
  }
}

/** Every step between the welcome and the review, as the review lists it: done, still needed, or skipped. */
export function reviewSteps(review: SetupReview): ReviewStep[] {
  return SETUP_STEPS.flatMap((step, index) => {
    if (step.key === 'welcome' || step.key === 'review') return []
    const isDone = review.steps_done.includes(step.key)
    const state: ReviewState = isDone ? 'done' : review.required_steps.includes(step.key) ? 'missing' : 'skipped'
    return [{ key: step.key, index, state, summary: isDone ? summaryOf(step.key, review) : '' }]
  })
}
