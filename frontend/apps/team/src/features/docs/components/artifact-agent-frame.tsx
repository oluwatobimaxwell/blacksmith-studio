import { AgentWorkingFrame } from '@blacksmith/ui-kit'
import { AGENT_AT_WORK } from '../utils/agent-at-work'

interface Props {
  /** What the agent is working on, for the question before stopping it, such as "page". */
  noun: string
  isWaiting: boolean
  onStop: () => void
}

/** The agent at work on an artifact, or waiting to start: round it, followed, with a way to stop it that asks first. */
export function ArtifactAgentFrame({ noun, isWaiting, onStop }: Props) {
  return (
    <AgentWorkingFrame
      name={AGENT_AT_WORK.name}
      avatar={AGENT_AT_WORK.avatar}
      isWaiting={isWaiting}
      onStop={onStop}
      confirmStopOn={noun}
    />
  )
}
