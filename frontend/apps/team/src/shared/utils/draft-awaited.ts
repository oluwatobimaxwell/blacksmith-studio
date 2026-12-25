import type { FlowDraft, TaskStatusEnum } from '@blacksmith/api'

/** The part the ticket's stage drafts and waits to have approved, or undefined outside Plan and Specs. */
export const draftOfStage = (drafts: readonly FlowDraft[], status: TaskStatusEnum) =>
  drafts.find((draft) => draft.stage === status)
