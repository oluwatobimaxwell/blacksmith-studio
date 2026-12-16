import { AGENT_CHAT, type StudioPanelKind } from '@/features/studio-panel'
import { SPRINT_CARD_VIEWS } from './sprint-card-views'

/** The plain chat beside a sprint plan's editor: openers for setting the sprint up, and the agent's writing as cards
 *  that put each part in the plan. */
export const SPRINT_CHAT: StudioPanelKind = {
  ...AGENT_CHAT,
  starters: [
    'Set up this sprint from what we planned',
    'Break the goal into tasks',
    'Is this sprint too big for two weeks?',
  ],
  cardViews: SPRINT_CARD_VIEWS,
}
