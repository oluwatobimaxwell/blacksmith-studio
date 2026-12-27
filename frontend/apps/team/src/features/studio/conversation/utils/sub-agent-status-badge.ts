import type { ChatCardStatusProps } from '@blacksmith/ui-kit'
import type { SubAgentStatus } from './sub-agent-state'

/** How a stage agent's card says where its part is. */
export const SUB_AGENT_STATUS_BADGE: Record<SubAgentStatus, ChatCardStatusProps> = {
  starting: { label: 'Starting', isWorking: true },
  working: { label: 'Working', isWorking: true },
  done: { label: 'Done', intent: 'success' },
  stopped: { label: 'Stopped', intent: 'danger' },
}
