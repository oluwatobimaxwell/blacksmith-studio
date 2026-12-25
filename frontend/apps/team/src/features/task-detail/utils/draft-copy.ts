import type { FlowDraftPartEnum } from '@blacksmith/api'

/** What waiting for each part Flow drafts says on the ticket: while it is written, and once it is. */
export const DRAFT_COPY: Record<FlowDraftPartEnum, { drafting: string; awaiting: string }> = {
  intent: {
    drafting: 'The planning agent is writing the intent.',
    awaiting: 'Read the intent, and approve it so the spec can be written.',
  },
  spec: {
    drafting: 'The planning agent is writing the spec.',
    awaiting: 'Read the spec below, and approve it so the teammate can build it.',
  },
}
