import { useMemo } from 'react'
import type { ProjectLinks } from '@blacksmith/common/project-links'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useTicketDrawer } from '@/shared/ticket-link'
import { MY_TASKS_PANEL, agentHref, membersHref } from '@/shared/utils'

/** This app's routes for the project that is open, for the shared
 *  project surfaces. */
export function useAppProjectLinks(): ProjectLinks {
  const p = useBuildPath()
  const { hrefOf } = useTicketDrawer()
  return useMemo(
    () => ({
      project: p.build(Path.Project),
      sprints: p.build(Path.Sprints),
      // Every task of yours opens in a panel over the project home.
      myTasks: `${p.build(Path.ProjectOverview)}?${MY_TASKS_PANEL.key}=${MY_TASKS_PANEL.open}`,
      teammates: membersHref(p),
      githubSettings: p.build(Path.ProjectSettingsGithub),
      sprint: (sprintId) => p.build(Path.SprintDetail, { sprintId }),
      task: (_sprintId, taskId) => hrefOf(taskId),
      taskStudio: (sprintId, taskId) => p.build(Path.TaskStudio, { sprintId, taskId }),
      teammate: () => agentHref(p),
      member: () => membersHref(p),
      docs: p.build(Path.ProjectDocs),
      doc: (docId) => p.build(Path.ProjectDocDetail, { docId }),
    }),
    [p, hrefOf],
  )
}
