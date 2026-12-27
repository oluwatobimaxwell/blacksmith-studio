import type { UserBrief } from '@blacksmith/api'
import { PersonLink } from '@/shared/components/person-link'
import { useMarkerName } from './hooks/use-marker-name'

interface QaMarkerProps {
  person: UserBrief | null | undefined
  agentSlug: string | undefined
  /** A link to the person, or their name alone. */
  linked?: boolean
}

/** Who marked a test case: the person, or the agent that tested it when no one did. */
export function QaMarker({ person, agentSlug, linked = false }: QaMarkerProps) {
  const name = useMarkerName(person, agentSlug)
  return person && linked ? <PersonLink person={person} /> : <>{name}</>
}
