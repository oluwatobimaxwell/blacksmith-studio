import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen, waitFor } from '@blacksmith/test-utils'
import { PanelHost } from '@blacksmith/ui-kit'
import { server } from '@/__tests__/mocks/server'
import { buildSprint, PROJECT_ID, WORKSPACE_ID } from '@/__tests__/mocks/fixtures'
import { patchMockState } from '@/__tests__/mocks/state'
import { Path } from '@/router/paths'
import { AppProjectLinks } from '@/shared/project-links'
import ProjectPage from '../project'

const API = 'http://localhost:8000'

const task = (id: string, title: string, status: string) => ({
  id,
  title,
  status,
  code: id.toUpperCase(),
  sprint: 's-1',
  completed_at: status === 'done' ? new Date().toISOString() : null,
})

const page = (results: unknown[]) => ({
  count: results.length,
  total_pages: 1,
  page: 1,
  page_size: 20,
  next: null,
  previous: null,
  results,
})

const me = {
  id: 'human:1',
  kind: 'human',
  name: 'Ada',
  role: 'Owner',
  avatar_url: '',
  initials: 'A',
  is_you: true,
  user_id: 1,
  slug: null,
}

function serve() {
  const asked: string[] = []
  server.use(
    http.get(`${API}/api/ai/teammates/`, () => HttpResponse.json([me])),
    http.get(`${API}/api/tasks/mine/`, ({ request }) => {
      const state = new URL(request.url).searchParams.get('state') ?? ''
      asked.push(state)
      return HttpResponse.json(
        page(state === 'done' ? [task('t-9', 'Ship the export', 'done')] : [task('t-1', 'Add login', 'in_progress')]),
      )
    }),
  )
  return asked
}

function renderHome(search = '') {
  patchMockState({ sprints: [buildSprint({ status: 'active' })] })
  return renderRoute(
    [
      {
        path: Path.ProjectOverview,
        element: (
          <PanelHost>
            <AppProjectLinks>
              <ProjectPage />
            </AppProjectLinks>
          </PanelHost>
        ),
      },
    ],
    { initialEntries: [`/${WORKSPACE_ID}/projects/${PROJECT_ID}/overview${search}`] },
  )
}

describe('My tasks on the project home', () => {
  it('should open every task of mine in the page panel from my row in Team at work', async () => {
    const asked = serve()
    const { user } = renderHome()

    await user.click(await screen.findByRole('button', { name: /^You/ }))

    const row = await screen.findByRole('link', { name: /add login/i })
    expect(row).toHaveAttribute('href', `/${WORKSPACE_ID}/projects/${PROJECT_ID}/sprints/s-1/tasks/t-1`)

    await user.click(screen.getByRole('tab', { name: 'Done' }))

    expect(await screen.findByText('Ship the export')).toBeInTheDocument()
    await waitFor(() => expect(asked).toContain('done'))
  })

  it('should open the panel straight from a link', async () => {
    serve()
    renderHome('?mine=all')

    expect(await screen.findByRole('link', { name: /add login/i })).toBeInTheDocument()
  })
})
