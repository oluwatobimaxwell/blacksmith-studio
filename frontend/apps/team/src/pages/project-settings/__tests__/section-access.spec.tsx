import { describe, expect, it } from 'vitest'
import { renderRoute, screen } from '@blacksmith/test-utils'
import { PROJECT_ID, WORKSPACE_ID, buildProject } from '@/__tests__/mocks/fixtures'
import { patchMockState } from '@/__tests__/mocks/state'
import ProjectSettingsPage from '../project-settings'
import { availableSections } from '../utils/settings-sections'

interface Given {
  canManageMembers: boolean
  canManage?: boolean
  /** On the project; a workspace owner or admin may not be. */
  isOnProject?: boolean
}

function project({ canManageMembers, canManage = true, isOnProject = true }: Given) {
  return {
    ...buildProject({ setup_status: 'complete' }),
    can_manage: canManage,
    can_manage_members: canManageMembers,
    my_membership: isOnProject
      ? {
          id: 'membership-1',
          archetype: 'startup-senior',
          specialization: 'fullstack',
          onboarding_completed_at: '2026-05-13T00:00:00Z',
          is_owner: canManage,
        }
      : null,
  } as unknown as ReturnType<typeof buildProject>
}

function slugsFor(access: Given) {
  return availableSections({ project: project(access), hasPreview: false }).map((s) => s.slug)
}

function renderSettingsAt(section: string) {
  return renderRoute(
    [
      {
        path: '/:workspaceId/projects/:projectId/settings',
        element: <ProjectSettingsPage />,
        children: [
          { path: 'general', element: <p>General page</p> },
          { path: 'members', element: <p>Members page</p> },
        ],
      },
    ],
    { initialEntries: [`/${WORKSPACE_ID}/projects/${PROJECT_ID}/settings/${section}`] },
  )
}

describe('project settings sections', () => {
  it("should leave a personal project's workspace and members out of the rail", () => {
    expect(slugsFor({ canManageMembers: false })).not.toContain('workspace')
    expect(slugsFor({ canManageMembers: false })).not.toContain('members')
    expect(slugsFor({ canManageMembers: true })).toEqual(expect.arrayContaining(['workspace', 'members']))
  })

  it('should keep the danger zone to whoever may manage the project', () => {
    expect(slugsFor({ canManageMembers: false, canManage: false })).not.toContain('danger')
    expect(slugsFor({ canManageMembers: false })).toContain('danger')
  })

  it('should show a workspace owner who is not on the project its settings', async () => {
    patchMockState({ project: project({ canManageMembers: true, isOnProject: false }) })
    renderSettingsAt('members')

    expect(await screen.findByText('Members page')).toBeInTheDocument()
    expect(slugsFor({ canManageMembers: true, isOnProject: false })).toContain('danger')
  })

  it("should send a hidden section's URL to General", async () => {
    patchMockState({ project: project({ canManageMembers: false }) })
    renderSettingsAt('members')

    expect(await screen.findByText('General page')).toBeInTheDocument()
  })

  it('should open a section the project shows', async () => {
    patchMockState({ project: project({ canManageMembers: true }) })
    renderSettingsAt('members')

    expect(await screen.findByText('Members page')).toBeInTheDocument()
  })
})
