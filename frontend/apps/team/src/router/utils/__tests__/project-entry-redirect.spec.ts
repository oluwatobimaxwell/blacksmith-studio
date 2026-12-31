import { describe, expect, it } from 'vitest'
import { SetupStepEnum, type MyMembership, type Project } from '@blacksmith/api'
import { buildProject } from '@/__tests__/mocks/fixtures'
import { Path } from '@/router/paths'
import { projectEntryRedirect } from '../project-entry-redirect'

function membership(overrides: Partial<MyMembership> = {}): MyMembership {
  return {
    is_owner: false,
    onboarding_completed_at: null,
    archetype: 'startup-senior',
    specialization: 'fullstack',
    level: 1,
    ...overrides,
  } as MyMembership
}

function project(overrides: Partial<Project> = {}): Project {
  return buildProject({ setup_status: 'complete', ...overrides })
}

describe('projectEntryRedirect · the owner', () => {
  it('should let a finished project through', () => {
    expect(projectEntryRedirect(project())).toBeNull()
  })

  it('should send an unfinished project back to its setup, whichever step it stopped at', () => {
    for (const step of Object.values(SetupStepEnum)) {
      expect(projectEntryRedirect(project({ setup_status: 'incomplete', setup_step: step }))).toBe(Path.ProjectSetup)
    }
  })

  it('should send an unfinished project with no repo back to the list', () => {
    expect(projectEntryRedirect(project({ setup_status: 'incomplete', repo_full_name: '' }))).toBe(Path.Projects)
  })
})

describe('projectEntryRedirect · an assigned member', () => {
  it('should send someone mid-join to joining, never to an EM', () => {
    expect(projectEntryRedirect(project({ my_membership: membership() }))).toBe(Path.ProjectJoin)
  })

  it('should hold a member on an unfinished project in their join flow', () => {
    // Never the owner's setup: they cannot finish it.
    expect(projectEntryRedirect(project({ setup_status: 'incomplete', my_membership: membership() }))).toBe(
      Path.ProjectJoin,
    )
  })

  it('should let a joined member through', () => {
    expect(
      projectEntryRedirect(project({ my_membership: membership({ onboarding_completed_at: '2026-05-13T00:00:00Z' }) })),
    ).toBeNull()
  })
})
