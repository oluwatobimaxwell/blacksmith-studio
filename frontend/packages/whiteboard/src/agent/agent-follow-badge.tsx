import { AgentWorkingFrame } from '@blacksmith/ui-kit'
import { useBoard } from '../store/board-store-context'

/** While the view follows the agent: the agent at work round the board, with a way to stop. Stopping stops the agent,
 *  after asking, when it can be stopped, and stops following either way. */
export function AgentFollowBadge({ onStopAgent }: { onStopAgent?: () => void }) {
  const agent = useBoard((state) => (state.following ? state.agent : null))
  const stopFollowing = useBoard((state) => state.stopFollowing)
  if (!agent) return null
  return (
    <AgentWorkingFrame
      name={agent.name}
      avatar={agent.avatar}
      isWaiting={agent.waiting}
      onStop={() => {
        onStopAgent?.()
        stopFollowing()
      }}
      confirmStopOn={onStopAgent && 'board'}
    />
  )
}
