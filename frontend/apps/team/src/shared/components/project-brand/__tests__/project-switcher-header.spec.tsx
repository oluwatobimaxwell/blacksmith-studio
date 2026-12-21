import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { buildProject } from '@/__tests__/mocks/fixtures'
import { ProjectSwitcherHeader } from '../project-switcher-header'
import type { RepoStatusMeta } from '../use-project-brand'

const CONNECTED: RepoStatusMeta = {
  tone: 'connected',
  label: 'Connected',
  description: 'Repo linked and the reviewer app is live.',
  color: 'success',
  soft: 'success.soft',
}

function renderHeader(overrides: Partial<Parameters<typeof ProjectSwitcherHeader>[0]> = {}) {
  return render(
    <ProjectSwitcherHeader
      // The badge reads the member's own level, not the project's
      // calibration reference — `Project.level` is frozen at
      // acceptance and never what a header shows.
      project={buildProject({
        name: 'Atlas',
        my_membership: {
          id: 'm-1',
          archetype: 'craft-senior',
          specialization: 'frontend',
          discipline: 'frontend',
          level: 2,
          onboarding_completed_at: null,
          is_owner: true,
        },
      })}
      settingsPath="/w/workspace-uuid-1/p/project-uuid-1/settings"
      githubSettingsPath="/w/workspace-uuid-1/p/project-uuid-1/settings/github"
      settingsLinkState={{}}
      repoUrl="https://github.com/acme/atlas"
      repoFullName="acme/atlas"
      status={CONNECTED}
      onNavigate={vi.fn()}
      {...overrides}
    />,
  )
}

describe('ProjectSwitcherHeader', () => {
  it('should present the current project by its name and repository, with no level', () => {
    renderHeader()
    expect(screen.getByText('Atlas')).toBeInTheDocument()
    expect(screen.getByText('acme/atlas')).toBeInTheDocument()
    expect(screen.queryByText('L2')).not.toBeInTheDocument()
  })

  it('should link settings to the project settings path', () => {
    renderHeader()
    const settings = screen.getByRole('link', { name: /settings/i })
    expect(settings).toHaveAttribute('href', '/w/workspace-uuid-1/p/project-uuid-1/settings')
  })

  it('should close the popover when settings is followed', () => {
    const onNavigate = vi.fn()
    renderHeader({ onNavigate })
    screen.getByRole('link', { name: /settings/i }).click()
    expect(onNavigate).toHaveBeenCalledOnce()
  })

  it('should open the linked repo on GitHub in a new tab', () => {
    renderHeader()
    const repo = screen.getByRole('link', { name: /open acme\/atlas on github/i })
    expect(repo).toHaveAttribute('href', 'https://github.com/acme/atlas')
    expect(repo).toHaveAttribute('target', '_blank')
  })

  it('should drop into github settings when no repo is linked', () => {
    renderHeader({
      repoUrl: null,
      repoFullName: '',
      status: {
        tone: 'missing',
        label: 'No repository linked',
        description: 'Link a repo to wire up verification and PR review.',
        color: 'danger',
        soft: 'danger.soft',
      },
    })
    expect(screen.getByText('Link a repository')).toBeInTheDocument()
    const fix = screen.getByRole('link', { name: /fix the github connection/i })
    expect(fix).toHaveAttribute('href', '/w/workspace-uuid-1/p/project-uuid-1/settings/github')
  })
})
