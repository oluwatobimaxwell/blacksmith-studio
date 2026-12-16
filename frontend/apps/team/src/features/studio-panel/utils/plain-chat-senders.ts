import { isCardTool } from '@blacksmith/common/tool-cards'
import type { ConversationMessage } from '@blacksmith/ui-kit'

/** The tools a plain chat draws as their own cards, beside the shared ones: its offer of the studio. */
const OWN_CARD_TOOLS = ['offer_studio']

/** Whether a person said a plain chat's message, rather than an agent. */
export function isPersonMessage(message: ConversationMessage): boolean {
  return !message.senderId.startsWith('agent:')
}

/** Which tools a plain chat draws as their own cards: the shared ones, its own, and the page's. */
export function plainCardTools(pageCardTools: readonly string[]): (tool: string) => boolean {
  return (tool) => isCardTool(tool) || OWN_CARD_TOOLS.includes(tool) || pageCardTools.includes(tool)
}
