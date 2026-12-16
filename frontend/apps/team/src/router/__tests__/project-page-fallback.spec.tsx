import { describe, expect, it } from 'vitest'
import { renderRoute, screen } from '@blacksmith/test-utils'
import { ProjectHomeRedirect } from '@blacksmith/common/project-home-redirect'
import { Path } from '@/router/paths'

describe('a project page this app does not have', () => {
  it('should open the project rather than a dead end', async () => {
    renderRoute(
      [
        { path: Path.Project, element: <p>Project home</p> },
        { path: Path.Sprints, element: <p>Sprints</p> },
        { path: Path.ProjectPageFallback, element: <ProjectHomeRedirect /> },
      ],
      { initialEntries: ['/w1/projects/p1/meetings/c1'] },
    )

    expect(await screen.findByText('Project home')).toBeInTheDocument()
  })
})
