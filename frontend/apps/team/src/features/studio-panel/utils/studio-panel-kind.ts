import type { ToolCardView } from '@blacksmith/common/tool-cards'

/** The agent's plain chat as a page has it: the openers it offers, who has the panel, and how the agent's tools that
 *  are the page's own show in it. */
export interface StudioPanelKind {
  /** Only whoever manages the project has the panel; the page shows alone to anyone else. */
  managersOnly: boolean
  /** Openers before anything is said in it. */
  starters: readonly string[]
  /** Cards for the page's own tools, such as an editor's writing, by tool. */
  cardViews?: Readonly<Record<string, ToolCardView>>
}

/** Every page's panel, unless it has openers of its own. */
export const AGENT_CHAT: StudioPanelKind = {
  managersOnly: false,
  starters: ['What happened on the project this week?', 'Which tickets are stuck?', 'What should I work on next?'],
}

/** Infrastructures': opening on the environments. */
export const DEVOPS_CHAT: StudioPanelKind = {
  ...AGENT_CHAT,
  starters: ['Why did the last deploy fail?', 'What is running on each environment?', 'Show me the recent errors.'],
}

/** The Security center's, for whoever manages the project. */
export const SECURITY_CHAT: StudioPanelKind = {
  managersOnly: true,
  starters: [
    'Which threats should we fix first?',
    'Are any of these findings not real?',
    'Write fix tickets for the critical ones.',
  ],
}
