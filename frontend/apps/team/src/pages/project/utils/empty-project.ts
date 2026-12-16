import type { DeployTarget, ProjectDocument, Sprint } from '@blacksmith/api'

interface ProjectContents {
  sprints: Sprint[]
  docs: ProjectDocument[]
  environments: DeployTarget[]
}

/** A project nothing has been started on: no sprint, no doc and no environment made in Infrastructures. */
export function isEmptyProject({ sprints, docs, environments }: ProjectContents): boolean {
  return sprints.length === 0 && docs.length === 0 && environments.length === 0
}
