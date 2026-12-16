import type { Project } from '@blacksmith/api'

export const PROJECT_ID = 'project-uuid-1'
export const WORKSPACE_ID = 'workspace-uuid-1'

export function buildProject(overrides: Partial<Project> = {}): Project {
  return {
    id: PROJECT_ID,
    user: 1,
    organization: WORKSPACE_ID,
    name: 'loan-servicing',
    archetype: 'startup-senior',
    specialization: 'fullstack',
    effective_archetype: 'startup-senior',
    effective_specialization: 'fullstack',
    setup_path: 'new',
    status: 'active',
    setup_status: 'incomplete',
    setup_step: 'em-conversation',
    selected_repo_id: '',
    repo_full_name: 'tobi/loan-servicing',
    github_installation_id: null,
    level: 1,
    tech_stack: [],
    created_at: '2026-05-13T00:00:00Z',
    updated_at: '2026-05-13T00:00:00Z',
    ...overrides,
  } as Project
}
