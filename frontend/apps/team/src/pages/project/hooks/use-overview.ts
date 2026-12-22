import { useMemo } from 'react'
import type { ProjectDocument, Task } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { sprintBurnup, statusBreakdown } from '@/shared/utils'
import {
  isEmptyProject,
  needsYou,
  openPullRequests,
  projectHeadline,
  projectHealth,
  sprintDay,
  sprintVerdict,
  teamAtWork,
} from '../utils'
import { useOverviewData } from './use-overview-data'

/** How many recently changed docs the overview lists. */
const DOCS_SHOWN = 5

/**
 * What the project home's sections show, worked out from the project as it is: the running sprint's verdict and how its work
 * stands, what waits on the reader, who is at work, the docs changed lately, the sprint's open pull
 * requests, and whether nothing has been started on the project yet.
 */
export function useOverview() {
  const data = useOverviewData()
  const p = useBuildPath()
  const {
    sprint,
    tasks,
    sprints,
    environments,
    docs,
    teammates,
    runs,
    currentUserId,
    project,
    branchEnvironments,
    threats,
  } = data
  const canManage = Boolean(project?.can_manage)

  return useMemo(() => {
    const taskHref = (task: Task) => p.build(Path.TaskDetail, { sprintId: task.sprint, taskId: task.id })
    const burnup = sprint ? sprintBurnup(tasks, sprint.start_date, sprint.end_date) : null
    const recentDocs = [...docs].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, DOCS_SHOWN)
    const verdict = sprint && burnup ? sprintVerdict(sprint, tasks, burnup) : null
    const pullRequests = openPullRequests(tasks, branchEnvironments)
    const team = teamAtWork(teammates, runs, tasks)
    const needs = needsYou({
      tasks,
      environments,
      currentUserId,
      canManage,
      taskHref,
      infrastructuresHref: p.build(Path.ProjectInfrastructures),
      threats,
      securityHref: p.build(Path.ProjectSecurity),
    })
    const day = sprintDay(burnup)
    return {
      ...data,
      verdict,
      burnup,
      /** The running sprint's tasks by where they stand. */
      stages: sprint ? statusBreakdown(sprint.task_counts) : [],
      /** Where the sprint is in its days, "day 4 of 15". */
      sprintDay: day,
      /** The project's health in one figure, and the line that says why. */
      health: projectHealth(needs, verdict, environments, threats),
      headline: projectHeadline({ environments, sprint, verdict, sprintDay: day, pullRequests, needs, threats }),
      /** The project has run or planned a sprint before: between sprints rather than before the first. */
      hasHadASprint: sprints.length > 0,
      needs,
      team,
      recentDocs,
      pullRequests,
      /** Environments that need someone to act, by the rule every page shares: the Environments section's count. */
      /** No sprint, doc or environment yet: the page is one empty state, pointing to the first things to do. Read once
       *  loaded; the page shows a placeholder until then. */
      isNew: isEmptyProject({ sprints, docs, environments }),
      taskHref,
      docHref: (doc: ProjectDocument) => p.build(Path.ProjectDocDetail, { docId: doc.id }),
      /** A task's Preview page in the studio, where its branch's feature environment is deployed and followed. */
      previewHref: (task: Task) =>
        p.build(Path.TaskStudioView, { sprintId: task.sprint, taskId: task.id, view: 'preview' }),
    }
  }, [
    data,
    p,
    sprint,
    tasks,
    sprints,
    environments,
    docs,
    teammates,
    runs,
    currentUserId,
    canManage,
    branchEnvironments,
  ])
}
