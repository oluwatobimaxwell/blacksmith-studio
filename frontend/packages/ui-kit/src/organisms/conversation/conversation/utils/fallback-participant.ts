import type { Participant } from '../../types'

/**
 * Defensive: if a message references a participant we weren't given,
 * render with a muted "Unknown" persona instead of crashing.
 */
export function fallbackParticipant(senderId: string): Participant {
  return {
    id: senderId,
    name: 'Unknown',
    avatarLabel: '?',
    tone: 'system',
  }
}
