import { MessageCircleQuestion } from 'lucide-react'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import type { ChatIntro } from '@/features/studio/conversation/utils/chat-intro'
import type { StarterPrompt } from '@/features/studio/conversation/utils/starter-prompt'

/** What an empty plain chat opens with. */
export const PLAIN_CHAT_INTRO: ChatIntro = {
  title: 'Chat with the agent',
  question: 'What would you like to know?',
  branchNote: `It knows the project's sprints, tickets, ${ARTIFACT_WORDS.docs}, deploys and security, and changes no code: for that, it takes you to the studio.`,
}

/** A plain chat's openers as the chips an empty chat offers, each put in the composer as it is. */
export function plainStarterPrompts(starters: readonly string[]): StarterPrompt[] {
  return starters.map((text) => ({ command: text, icon: MessageCircleQuestion, title: text, hint: '' }))
}
