import type { SprintStatusEnum } from '@blacksmith/api'

/** How a sprint's status reads wherever it shows: its word, the badge's intent, and its dot's colour. The server's
 *  `planned` reads "Upcoming", beside Active, Completed and Archived. */
export const SPRINT_STATUS_LOOK: Record<
  SprintStatusEnum,
  { label: string; intent: 'neutral' | 'primary' | 'success'; dot: string }
> = {
  draft: { label: 'Draft', intent: 'neutral', dot: 'ink.faint' },
  planned: { label: 'Upcoming', intent: 'primary', dot: 'brand' },
  active: { label: 'Active', intent: 'success', dot: 'success' },
  completed: { label: 'Completed', intent: 'neutral', dot: 'ink.faint' },
  archived: { label: 'Archived', intent: 'neutral', dot: 'ink.faint' },
}
