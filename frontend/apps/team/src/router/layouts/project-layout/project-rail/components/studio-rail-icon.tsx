import { AgentAvatar } from '@/shared/components/agent-avatar'
import type { StudioStatus } from '@/features/studio/screen/utils/studio-status'
import { THE_AGENT } from '@/shared/utils/the-agent'

/** The studio on the rail: the agent's face as the conversation shows it, ringed while any of its chats is working. */
export function StudioRailIcon({ standing }: { standing: StudioStatus }) {
  return <AgentAvatar size="sm" isWorking={standing.tone === 'working'} label={standing.text || THE_AGENT.name} />
}
