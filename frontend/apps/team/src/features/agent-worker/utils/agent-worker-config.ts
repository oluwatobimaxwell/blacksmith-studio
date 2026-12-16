import type { ChatSkills } from '@/features/studio/composer/utils/skill-commands'
import type { ChatIntro } from '@/features/studio/conversation/utils/chat-intro'

/** What the agent offers where it is opened: its skills, and what its empty chat opens with. */
export interface AgentWorkerConfig {
  skills: ChatSkills
  intro: (projectName: string, teammateName: string) => ChatIntro
}
