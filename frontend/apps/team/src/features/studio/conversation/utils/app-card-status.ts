import type { ChatCardStatusProps } from '@blacksmith/ui-kit'

interface Args {
  /** The agent is at work on the app now: its latest step is this card's. */
  isLive: boolean
  /** Its call making the app has not answered yet. */
  isMaking: boolean
  /** Why it was not made, when it was refused. */
  refusal: string
  /** The turn's last call making it answered that it did. */
  isMade: boolean
}

/** How the app's card stands: being made, being built, made, or refused; nothing for work on an app made before. */
export function appCardStatus({ isLive, isMaking, refusal, isMade }: Args): ChatCardStatusProps | null {
  if (refusal) return { label: 'Not made', intent: 'danger' }
  if (isMaking) return { label: 'Making the app', isWorking: true }
  if (isLive) return { label: 'Building', intent: 'primary', isWorking: true }
  return isMade ? { label: 'Made', intent: 'success' } : null
}
