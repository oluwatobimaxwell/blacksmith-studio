import { useState } from 'react'
import type { ArtifactStarter } from '../utils/artifact-starter'

/** Starting an empty artifact by asking the agent: whether it can be asked here, and the starter asked, which the
 *  empty state shows until the agent's work arrives. A starter is anything with a request for the agent. */
export function useArtifactStarters<Starter extends { request: string } = ArtifactStarter>(
  onAskAgent: ((request: string) => void) | undefined,
) {
  const [asked, setAsked] = useState<Starter | null>(null)
  return {
    canAsk: onAskAgent !== undefined,
    asked,
    ask: (starter: Starter) => {
      if (!onAskAgent) return
      onAskAgent(starter.request)
      setAsked(starter)
    },
  }
}

export type ArtifactStartersState<Starter extends { request: string } = ArtifactStarter> = ReturnType<
  typeof useArtifactStarters<Starter>
>
