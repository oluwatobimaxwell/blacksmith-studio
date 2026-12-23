import type { FlowWaitReasonEnum } from '@blacksmith/api'

/** What the person is asked to do about a ticket waiting on them. */
export const FLOW_WAIT_WORDS: Record<FlowWaitReasonEnum, string> = {
  qa: 'Run its test cases',
  design_review: 'Review its design',
  accept: 'Accept and merge it',
}
