import { SprintStatusEnum, type Sprint } from '@blacksmith/api'

export interface SprintTarget {
  id: string
  label: string
}

/** Where a ticket can go: the sprint running and those still to come, then the backlog; never `excludeId`. The same
 *  places the server lets a ticket be written or moved to. */
export function sprintTargets(sprints: Sprint[], excludeId: string | undefined, backlog?: Sprint): SprintTarget[] {
  const open = sprints
    .filter(
      (s) => s.id !== excludeId && (s.status === SprintStatusEnum.ACTIVE || s.status === SprintStatusEnum.PLANNED),
    )
    .sort(
      (a, b) =>
        Number(b.status === SprintStatusEnum.ACTIVE) - Number(a.status === SprintStatusEnum.ACTIVE) ||
        a.number - b.number,
    )
    .map((s) => ({ id: s.id, label: s.status === SprintStatusEnum.ACTIVE ? `${s.name} (running)` : s.name }))
  return backlog && backlog.id !== excludeId ? [...open, { id: backlog.id, label: 'Backlog' }] : open
}
