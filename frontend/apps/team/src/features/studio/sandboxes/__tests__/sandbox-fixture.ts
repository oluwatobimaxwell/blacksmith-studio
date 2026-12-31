import type { ProjectSandbox } from '@blacksmith/api'

/** A sandbox as the project's list sends it: an idle chat's, unless told otherwise. */
export const sandbox = (over: Partial<ProjectSandbox> = {}): ProjectSandbox => ({
  id: 's1',
  name: 'box-1',
  project_id: 'p1',
  project_name: 'CST UI Kit',
  state: 'ready',
  is_busy: false,
  busy_with: null,
  busy_since: null,
  holder_kind: 'chat',
  holder_id: 'c1',
  holder_code: '',
  holder_title: 'Agreements app',
  owner_name: 'Ada',
  agent_slug: '',
  agent_name: '',
  last_used_at: new Date().toISOString(),
  can_free: true,
  free_refusal: '',
  ...over,
})
