import type { FlowDraftPartEnum } from '@blacksmith/api'

/** How each part Flow drafts reads on the ticket, and what waiting for it says. */
export const DRAFT_COPY: Record<FlowDraftPartEnum, { label: string; drafting: string; awaiting: string }> = {
  intent: {
    label: 'Intent',
    drafting: 'The planning agent is writing the intent.',
    awaiting: 'Read the intent, and approve it so the spec can be written.',
  },
  spec: {
    label: 'Spec',
    drafting: 'The planning agent is writing the spec.',
    awaiting: 'Read the spec below, and approve it so the teammate can build it.',
  },
}
