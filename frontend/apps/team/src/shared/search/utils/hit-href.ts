import { buildPath, Path } from '@/router/paths'
import type { SearchHit } from '@blacksmith/common/queries/search'

/**
 * Where a hit opens.
 *
 * The API sends ids and names and never a path, so this is the one
 * place that knows a task lives under its sprint and a tutoring
 * session under its track. Which is the right place for it: a route
 * rename is a frontend change, and it should not need a deploy of
 * anything else.
 *
 * `trail.parentId` is whatever the kind's route needs beyond its own
 * id — the sprint for a task, the channel for a message, the track
 * slug for a topic.
 *
 * Null for channels and messages, learning (topics, tech), the feature
 * catalogue, meetings and walkthroughs: the search still returns them, but they are the
 * user app's and this app has nowhere to open them.
 */
export function hitHref(hit: Pick<SearchHit, 'id' | 'kind' | 'trail'>): string | null {
  const project = {
    id: hit.trail.projectId,
    organization: hit.trail.workspaceId,
  }
  const { parentId } = hit.trail

  switch (hit.kind) {
    case 'session':
      return buildPath(Path.ProjectStudioChat, project, { sessionId: hit.id })
    case 'chat':
      return buildPath(Path.ProjectStudioPlainChat, project, { chatId: hit.id })
    case 'task':
      return buildPath(Path.TaskDetail, project, {
        sprintId: parentId,
        taskId: hit.id,
      })
    case 'sprint':
      return buildPath(Path.SprintDetail, project, { sprintId: hit.id })
    case 'doc':
      return buildPath(Path.ProjectDocDetail, project, { docId: hit.id })
    case 'note':
      return buildPath(Path.ProjectNotes, project)
    case 'teammate':
      return buildPath(Path.ProjectStudio, project)
    case 'member':
      return buildPath(Path.ProjectSettingsMembers, project)
    case 'channel':
    case 'message':
    case 'topic':
    case 'tech':
    case 'feature':
    case 'meeting':
    case 'walkthrough':
      return null
    case 'project':
    default:
      return buildPath(Path.Project, project)
  }
}
