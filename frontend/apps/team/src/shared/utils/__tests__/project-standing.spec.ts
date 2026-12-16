import { describe, expect, it } from 'vitest'
import type { Project, WorkProject } from '@blacksmith/api'
import { projectDot } from '@/shared/utils/project-dot'
import { recentProjects } from '@/shared/utils/recent-projects'

const NO_PRS = { approved: 0, changes: 0, review: 0, draft: 0 }
const work = (overrides: Partial<WorkProject>): WorkProject => ({
  id: 'p1',
  name: 'Atlas',
  last_activity: null,
  sprint: null,
  environments: [],
  pull_requests: NO_PRS,
  ...overrides,
})
const sprint = (health: string) =>
  ({ id: 's1', name: 'Sprint 1', number: 1, end_date: null, health, tasks_done: 0, tasks_total: 0 }) as never

describe('projectDot', () => {
  it('should be red for a sprint off track and amber for one at risk', () => {
    expect(projectDot(work({ sprint: sprint('off_track') }))).toBe('danger')
    expect(projectDot(work({ sprint: sprint('at_risk') }))).toBe('warning')
  })

  it('should be red for an environment that is down, whatever the sprint', () => {
    const down = {
      id: 'e1',
      name: 'Production',
      kind: 'production',
      infrastructure: 'i1',
      needs_redeploy: false,
      deploy_refusal: '',
      latest: { id: 'd1', state: 'failed', commit_sha: 'abc' },
      live: null,
      runtime: null,
    } as never
    expect(projectDot(work({ sprint: sprint('on_track'), environments: [down] }))).toBe('danger')
  })

  it('should be green with a sprint running, and nothing without one or without a reading', () => {
    expect(projectDot(work({ sprint: sprint('on_track') }))).toBe('success')
    expect(projectDot(work({}))).toBeNull()
    expect(projectDot(undefined)).toBeNull()
  })
})

describe('recentProjects', () => {
  const project = (id: string, name: string, status = 'active') => ({ id, name, status }) as Project

  it('should leave archived projects out and follow the work overview, most recently worked on first', () => {
    const projects = [project('a', 'Atlas'), project('b', 'Beacon'), project('c', 'Cargo', 'archived')]
    const ids = recentProjects(projects, [work({ id: 'b' }), work({ id: 'a' })]).map((p) => p.id)
    expect(ids).toEqual(['b', 'a'])
  })

  it('should put projects the overview does not list after it, by name', () => {
    const projects = [project('z', 'Zinc'), project('y', 'Yarrow'), project('a', 'Atlas')]
    const ids = recentProjects(projects, [work({ id: 'a' })]).map((p) => p.id)
    expect(ids).toEqual(['a', 'y', 'z'])
  })
})
