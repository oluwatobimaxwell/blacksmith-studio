import type { ProjectDeveloper } from '../data/use-org-project-reads'

export function displayName(developer: ProjectDeveloper): string {
  return developer.name || developer.email
}
