import type { FrameAgent } from '@/features/studio/design/hooks/use-frame-agent'
import type { AskAgentBoxState } from '../../../hooks/use-ask-agent-box'
import { useFramePick } from './use-frame-pick'

/** Picking an element on the running page to ask the agent to change: a click picks it and opens the ask box on it.
 *  Offered only while the page `isShown` running, with the agent there to ask. */
export function usePagePick(agent: FrameAgent, ask: AskAgentBoxState, isShown: boolean) {
  const pick = useFramePick(agent, ({ element, png }) => ask.askAbout(element, png))
  return { canPick: isShown && agent.canPick && ask.isAvailable, ...pick }
}
