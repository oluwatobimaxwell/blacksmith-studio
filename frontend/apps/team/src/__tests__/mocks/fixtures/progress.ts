import type { ProjectProgress } from '@blacksmith/api'

/** A project's progress with nothing running yet. */
export function buildProjectProgress(overrides: Partial<ProjectProgress> = {}): ProjectProgress {
  return {
    points_total: 0,
    has_open_pr: false,
    current_sprint: null,
    roadmap: null,
    ...overrides,
  }
}
