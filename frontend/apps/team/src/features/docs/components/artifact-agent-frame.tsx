import { AgentWorkingFrame } from '@blacksmith/ui-kit'
import { AGENT_AT_WORK } from '../utils/agent-at-work'

interface Props {
  /** What the agent is working on, for the question before stopping it, such as "page". */
  noun: string
  isWaiting?: boolean
  onStop: () => void
  /** Who is at work, its mark moving; the artifacts' own agent by default. */
  agent?: { name: string; avatar?: string }
}

/** An agent at work on an artifact or an app, or waiting to start: round it, followed, with a way to stop it that
 *  asks first. */
export function ArtifactAgentFrame({ noun, isWaiting = false, onStop, agent = AGENT_AT_WORK }: Props) {
  return (
    <AgentWorkingFrame
      name={agent.name}
      avatar={agent.avatar}
      isWaiting={isWaiting}
      onStop={onStop}
      confirmStopOn={noun}
    />
  )
}
