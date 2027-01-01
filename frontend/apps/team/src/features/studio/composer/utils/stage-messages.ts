import { Pause, Play, type LucideIcon } from 'lucide-react'
import { flowStageName } from '../../conversation/utils/flow-stage-label'
import type { StageAtWork } from '../../conversation/utils/stage-at-work'

/** The words the stage box sends the stage's agent: asks in the chat, which it answers like any other message. */
export const STAGE_MESSAGES = {
  pause: 'Pause here and wait for me before you go on.',
  resume: 'Carry on where you left off.',
  next: (stage: string) => `Wrap up what you are doing and move the ticket to ${flowStageName(stage)}.`,
}

/** The box's first control as the agent stands, and what its title adds: pause it at work, have it carry on once it
 *  waits, or once it stopped, pick its part up again where it stopped, which is no message (`message: null`) but Flow
 *  starting it again. */
export const STAGE_CONTROL: Record<
  StageAtWork['state'],
  { label: string; icon: LucideIcon; message: string | null; standing: string }
> = {
  working: { label: 'Pause', icon: Pause, message: STAGE_MESSAGES.pause, standing: '' },
  waiting: { label: 'Resume', icon: Play, message: STAGE_MESSAGES.resume, standing: ' · waiting for you' },
  stopped: { label: 'Continue', icon: Play, message: null, standing: ' · stopped' },
}
