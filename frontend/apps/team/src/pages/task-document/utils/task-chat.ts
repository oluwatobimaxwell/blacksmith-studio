import { AGENT_CHAT, type StudioPanelKind } from '@/features/studio-panel'
import { TASK_CARD_VIEWS } from './task-card-views'

/** The plain chat beside a task's editor: openers for writing it, and the agent's writing as cards that put each part
 *  in the task. */
export const TASK_CHAT: StudioPanelKind = {
  ...AGENT_CHAT,
  starters: ['Write this task from what I describe', 'Make the description clearer', 'What should this task wait on?'],
  cardViews: TASK_CARD_VIEWS,
}
