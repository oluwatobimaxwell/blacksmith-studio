import { Badge, type BadgeIntent } from '@blacksmith/ui-kit'

type NoteIntent = 'bug' | 'refactor' | 'debt' | 'idea' | 'question' | ''

const INTENT_LABEL: Record<Exclude<NoteIntent, ''>, string> = {
  bug: 'Bug',
  refactor: 'Refactor',
  debt: 'Tech debt',
  idea: 'Idea',
  question: 'Question',
}

const INTENT_TONE: Record<Exclude<NoteIntent, ''>, BadgeIntent> = {
  bug: 'danger',
  refactor: 'warning',
  debt: 'warning',
  idea: 'primary',
  question: 'neutral',
}

interface IntentBadgeProps {
  intent: NoteIntent
}

/** Small visual chip for a note's intent. Returns null for the empty
 *  / untagged case so the card stays clean when there's nothing
 *  meaningful to render. */
export function IntentBadge({ intent }: IntentBadgeProps) {
  if (!intent) return null
  return <Badge intent={INTENT_TONE[intent]}>{INTENT_LABEL[intent]}</Badge>
}
