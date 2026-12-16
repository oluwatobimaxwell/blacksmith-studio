import type { MyMembership, Project } from '@blacksmith/api'

export type { MyMembership }

export function getMyMembership(project: Project | null | undefined): MyMembership | null {
  return project?.my_membership ?? null
}
