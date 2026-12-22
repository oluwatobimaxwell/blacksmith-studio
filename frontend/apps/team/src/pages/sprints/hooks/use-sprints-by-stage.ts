import { SprintStatusEnum } from '@blacksmith/api'
import { useSprintDrafts } from '@/api/hooks/sprint-studio'
import { useLiveSprintsList } from '@/api/ws-v2'

/** The project's sprints by where they stand, the drafts still being planned among them, kept live. */
export function useSprintsByStage(projectId: string) {
  const drafts = useSprintDrafts(projectId)
  const active = useLiveSprintsList({ projectId, status: SprintStatusEnum.ACTIVE })
  const planned = useLiveSprintsList({ projectId, status: SprintStatusEnum.PLANNED })
  const completed = useLiveSprintsList({ projectId, status: SprintStatusEnum.COMPLETED })
  const archived = useLiveSprintsList({ projectId, status: SprintStatusEnum.ARCHIVED })
  return {
    drafts: drafts.data?.results ?? [],
    active: active.data?.results ?? [],
    planned: planned.data?.results ?? [],
    completed: completed.data?.results ?? [],
    archived: archived.data?.results ?? [],
    isLoading: [drafts, active, planned, completed, archived].some((list) => list.isLoading),
  }
}
