import { useMe } from '@/api/hooks/auth'
import { useProjectProgressLive } from '@/api/hooks/projects'
import { useTaskResync } from '@/api/ws-v2'
import { LiveConversationNotices } from './live-conversation-notices'

interface ProjectStreamsProps {
  projectId: string
}

/**
 * The project's live subscriptions, mounted only once the layout has
 * decided to actually show the project.
 *
 * They used to sit at the top of the layout, above the redirect
 * gates. Now that every surface links at the project itself and lets
 * the layout route, opening an unfinished project would subscribe and
 * unsubscribe again in the same breath, on every visit.
 *
 * The reader's own conversation notices, so every unread surface moves
 * the moment a message does. The project's progress is marked stale on every change,
 * so a road map opened later shows it. Runs, reviews and tickets are read live where they are
 * shown, from the project's v2 channel; what it cannot carry is read again
 * from here.
 */
export function ProjectStreams({ projectId }: ProjectStreamsProps) {
  useProjectProgressLive(projectId)
  useTaskResync(projectId)
  const { data: me } = useMe()
  return <>{me && <LiveConversationNotices userId={me.id} />}</>
}
