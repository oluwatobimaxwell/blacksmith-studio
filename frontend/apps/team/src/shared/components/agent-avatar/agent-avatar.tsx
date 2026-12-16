import { WorkingAvatar, type WorkingAvatarProps } from '@blacksmith/ui-kit'
import { agentMarkSrc } from '@/shared/utils/agent-mark-src'
import { THE_AGENT } from '@/shared/utils/the-agent'

interface Props {
  size?: WorkingAvatarProps['size']
  /** The mark's cursor blinking and its prompt nudging forward. */
  animated?: boolean
  /** Ringed while the agent works, and animated with it. */
  isWorking?: boolean
  /** What it says to a reader who cannot see it. */
  label?: string
}

/** The agent's mark: still, animated, or ringed and animated while it works. */
export function AgentAvatar({ size = 'sm', animated = false, isWorking = false, label }: Props) {
  return (
    <WorkingAvatar
      name={THE_AGENT.name}
      src={agentMarkSrc(THE_AGENT.avatarUrl, animated || isWorking)}
      size={size}
      isWorking={isWorking}
      label={label}
    />
  )
}
