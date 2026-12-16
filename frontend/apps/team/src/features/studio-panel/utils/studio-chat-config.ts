import type { AgentWorkerConfig } from '@/features/agent-worker'
import { CODE_SKILLS } from '@/features/studio/composer/utils/skill-commands'
import { codeIntro } from '@/features/studio/conversation/utils/chat-intro'

/** The studio's chats: the code skills, opening on the codebase. */
export const STUDIO_CHAT: AgentWorkerConfig = { skills: CODE_SKILLS, intro: codeIntro }
