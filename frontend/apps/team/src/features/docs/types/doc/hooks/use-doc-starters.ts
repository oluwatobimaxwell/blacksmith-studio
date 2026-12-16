import type { ArtifactStartersState } from '../../../hooks/use-artifact-starters'
import type { AskAgentBoxState } from '../../../hooks/use-ask-agent-box'

/** Starting an empty doc: a starter opens the Ask agent box on its request, for the rest of what is wanted to be
 *  added there before it is sent. Nothing is asked until then. */
export function useDocStarters(ask: AskAgentBoxState): ArtifactStartersState {
  return { canAsk: ask.isAvailable, asked: null, ask: (starter) => ask.prefill(starter.request) }
}
