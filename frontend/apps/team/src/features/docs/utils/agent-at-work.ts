import { agentMarkSrc } from '@/shared/utils/agent-mark-src'
import { THE_AGENT } from '@/shared/utils/the-agent'

/** Who an artifact shows at work: the agent, by name and by its mark moving. */
export const AGENT_AT_WORK = { name: THE_AGENT.name, avatar: agentMarkSrc(THE_AGENT.avatarUrl, true) }
