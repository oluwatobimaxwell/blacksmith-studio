import { projectsTemplatesListOptions, useApiQuery, type ProjectTemplate } from '@blacksmith/api'

export type { ProjectTemplate }

/**
 * Lists the curated starter templates an apprentice can fork into
 * their GitHub account during project setup.
 */
export function useTemplates() {
  return useApiQuery(projectsTemplatesListOptions())
}
