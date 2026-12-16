import { THE_AGENT, THE_REVIEWER } from '@/shared/utils'
import type { StepSpeaker } from './derive-teammate-step'

/** A next step's speaker as the status band shows it: its mark and its name. */
export interface SpeakerMark {
  name: string
  avatarUrl: string
}

/** Each speaker's mark: the agent's, or the reviewer's own. */
export const STEP_SPEAKERS: Record<StepSpeaker, SpeakerMark> = { agent: THE_AGENT, reviewer: THE_REVIEWER }
