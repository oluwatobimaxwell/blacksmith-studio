import type { ProjectSession } from '@blacksmith/api'
import pluralize from 'pluralize'
import type { StudioStatus } from '@/features/studio/screen/utils/studio-status'
import { chatStatus } from './chat-status'

/** How the person's studio chats stand together: working while any works, waiting while any waits for a machine,
 *  ready while any waits for a message, else idle; said with how many. */
export function studioStanding(sessions: readonly Pick<ProjectSession, 'latest_run'>[]): StudioStatus {
  const tones = sessions.map((session) => chatStatus(session).tone)
  const working = tones.filter((tone) => tone === 'working').length
  if (working) return { tone: 'working', text: `${pluralize('chat', working, true)} working` }
  const waiting = tones.filter((tone) => tone === 'waiting').length
  if (waiting) return { tone: 'waiting', text: `${pluralize('chat', waiting, true)} waiting for an agent computer` }
  const ready = tones.filter((tone) => tone === 'ready').length
  if (ready) return { tone: 'ready', text: `${pluralize('chat', ready, true)} ready` }
  return { tone: 'idle', text: '' }
}
