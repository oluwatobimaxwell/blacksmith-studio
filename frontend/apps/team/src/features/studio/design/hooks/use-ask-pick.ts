import type { AskAgentBoxState } from '@/features/docs/hooks/use-ask-agent-box'
import type { FrameAgent } from './use-frame-agent'
import { useFramePick } from './use-frame-pick'

/** Picking an element on what a frame shows to ask the agent to change it: a click picks it and opens the ask box on
 *  it. Offered only while it `isShown`, the frame can pick, and the agent is there to ask. */
export function useAskPick(agent: FrameAgent, ask: AskAgentBoxState, isShown: boolean) {
  const pick = useFramePick(agent, ({ element, png }) => ask.askAbout(element, png))
  return { canPick: isShown && agent.canPick && ask.isAvailable, ...pick }
}
