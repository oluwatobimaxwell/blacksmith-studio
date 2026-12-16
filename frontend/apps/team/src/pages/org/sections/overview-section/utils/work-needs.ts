import type { WorkProject } from '@blacksmith/api'
import type { AttentionItem } from '@blacksmith/common'
import { environmentNeeds } from '@/pages/project/utils/environment-needs'
import type { WorkLinks } from './work-links'

/** What in the workspace's work waits on someone: each environment notice that asks someone to act, read as the
 *  project's own Needs you reads it and leading to the same place, then a sprint off track or at risk. */
export function workNeeds(projects: WorkProject[], links: WorkLinks, canManage: boolean): AttentionItem[] {
  return projects.flatMap((project) => [...environmentItems(project, links, canManage), ...sprintItems(project, links)])
}

function environmentItems(project: WorkProject, links: WorkLinks, canManage: boolean): AttentionItem[] {
  return project.environments.flatMap((environment) =>
    environmentNeeds([environment], canManage, links.infrastructures(project.id)).map((need) => {
      const isOutage = need.kind === 'outage'
      return {
        id: need.key,
        tone: isOutage ? ('danger' as const) : ('warning' as const),
        topic: isOutage ? 'Environments down' : 'Environments to check',
        message: `${project.name} · ${environment.name}: ${need.title}`,
        detail: need.why,
        actionLabel: need.action,
        href: need.href,
      }
    }),
  )
}

function sprintItems(project: WorkProject, links: WorkLinks): AttentionItem[] {
  const { sprint } = project
  if (!sprint || (sprint.health !== 'off_track' && sprint.health !== 'at_risk')) return []
  const isOff = sprint.health === 'off_track'
  return [
    {
      id: `sprint:${sprint.id}`,
      tone: isOff ? 'danger' : 'warning',
      topic: isOff ? 'Sprints off track' : 'Sprints at risk',
      message: `${project.name} · Sprint ${sprint.number} is ${isOff ? 'off track' : 'at risk'}`,
      detail: `${sprint.tasks_done} of ${sprint.tasks_total} tasks done`,
      actionLabel: 'Open',
      href: links.sprint(project.id, sprint.id),
    },
  ]
}
