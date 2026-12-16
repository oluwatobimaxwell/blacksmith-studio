import type { MemberProject } from '@blacksmith/api'

/** What the confirm says before taking them off a project, or off their invite's list for it. */
export function removeFromProjectCopy(project: MemberProject | null): { title: string; description: string } {
  const name = project?.project_name ?? 'this project'
  if (project?.is_invited) {
    return {
      title: `Take ${name} off their invite?`,
      description: 'They will not join it when they accept. You can add it again until they do.',
    }
  }
  return {
    title: `Remove them from ${name}?`,
    description:
      'They lose access to the project. Their history on it is kept, and adding them back picks up where they left off.',
  }
}
