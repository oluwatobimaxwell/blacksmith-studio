import { CircleSlash, Clock } from 'lucide-react'
import type { WorkMode } from '@/shared/components/run-drawer'
import { AgentAvatar } from '@/shared/components/agent-avatar'

interface Props {
  mode: WorkMode
  label: string
}

/** What leads the working notice: the agent's ringed face at work, a clock while queued, or a stop sign while a review
 *  clears. */
export function WorkingNoticeLeading({ mode, label }: Props) {
  if (mode === 'stopping') return <CircleSlash size={16} aria-hidden />
  if (mode === 'queued') return <Clock size={16} aria-hidden />
  return <AgentAvatar isWorking label={label} />
}
