import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen, waitFor } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { server } from '@/__tests__/mocks/server'
import { ticketBranch } from '../../utils/studio-branch'
import { PreviewView } from '../components/preview/preview-view'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const PROJECT = 'p-1'
const BRANCH = 'feat/sct-001-health-check'
const task = { id: 't-1', code: 'SCT-001', github_branch: BRANCH } as unknown as Task

const live = {
  id: 'd-1',
  state: 'succeeded',
  stage: 'live',
  stage_service: '',
  commit_sha: 'abc1234',
  url: 'https://sct.example.dev',
  error: '',
}

/** The project's branch environments, and whether the reader may deploy this one. */
function mockBranch({
  deployed,
  canDeploy,
  takenDown = false,
}: {
  deployed: boolean
  canDeploy: boolean
  takenDown?: boolean
}) {
  const environment = {
    id: 'e-1',
    kind: 'feature',
    branch: BRANCH,
    label: 'sct',
    taken_down_at: takenDown ? '2026-11-22T10:00:00Z' : null,
    latest: live,
    live: takenDown ? null : live,
    runtime: { state: takenDown ? 'none' : 'running', detail: '' },
  }
  server.use(
    http.get(`${API}/api/deployments/:projectId/environments/`, () => HttpResponse.json(deployed ? [environment] : [])),
    http.get(`${API}/api/deployments/:projectId/branches/`, () =>
      HttpResponse.json({ branch: BRANCH, can_deploy: canDeploy }),
    ),
    http.get(`${API}/api/deployments/:projectId/deployments/:deploymentId/`, () =>
      HttpResponse.json({ ...live, log: 'Built\n', log_cursor: 6 }),
    ),
  )
}

function render() {
  return renderRoute([{ path: '/:projectId/studio', element: <PreviewView work={ticketBranch(task)} /> }], {
    initialEntries: [`/${PROJECT}/studio`],
  })
}

describe('PreviewView', () => {
  it('should offer the owner to deploy a branch not deployed yet, with what that does', async () => {
    mockBranch({ deployed: false, canDeploy: true })
    render()

    expect(await screen.findByRole('button', { name: /Deploy this branch/ })).toBeEnabled()
    expect(screen.getByText(BRANCH)).toBeInTheDocument()
    expect(screen.getByText('Not deployed')).toBeInTheDocument()
    expect(screen.getByText('Gone when the branch merges')).toBeInTheDocument()
  })

  it('should show a deployed branch live with its link and the way to deploy it again', async () => {
    mockBranch({ deployed: true, canDeploy: true })
    render()

    expect(await screen.findByRole('link', { name: 'https://sct.example.dev' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByText('Live')).toHaveLength(2))
    expect(await screen.findByRole('button', { name: /Redeploy/ })).toBeInTheDocument()
  })

  it('should say who deploys it to someone who may not', async () => {
    mockBranch({ deployed: false, canDeploy: false })
    render()

    expect(
      await screen.findByText(/The owner of this branch's work, or someone who manages the project, deploys it/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Deploy this branch/ })).not.toBeInTheDocument()
  })

  it('should ask before deploying, and deploy nothing when the owner says not now', async () => {
    mockBranch({ deployed: false, canDeploy: true })
    let asked = 0
    server.use(
      http.post(`${API}/api/deployments/:projectId/branches/deploy/`, () => {
        asked += 1
        return HttpResponse.json(live, { status: 201 })
      }),
    )
    const { user } = render()

    await user.click(await screen.findByRole('button', { name: /Deploy this branch/ }))
    expect(await screen.findByText(`Deploy ${BRANCH}?`)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Not now' }))

    expect(asked).toBe(0)
  })

  it('should say why the server refused to deploy it, once confirmed', async () => {
    mockBranch({ deployed: false, canDeploy: true })
    server.use(
      http.post(`${API}/api/deployments/:projectId/branches/deploy/`, () =>
        HttpResponse.json({ detail: 'Pick where feature environments deploy in Settings first.' }, { status: 400 }),
      ),
    )
    const { user } = render()

    await user.click(await screen.findByRole('button', { name: /Deploy this branch/ }))
    await user.click(await screen.findByRole('button', { name: 'Deploy' }))

    expect(await screen.findByText('Pick where feature environments deploy in Settings first.')).toBeInTheDocument()
  })

  it("should redeploy keeping the branch's data unless asked to copy staging's again", async () => {
    mockBranch({ deployed: true, canDeploy: true })
    const sent: unknown[] = []
    server.use(
      http.post(`${API}/api/deployments/:projectId/branches/deploy/`, async ({ request }) => {
        sent.push(await request.json())
        return HttpResponse.json(live, { status: 201 })
      }),
    )
    const { user } = render()

    await user.click(await screen.findByRole('button', { name: /Redeploy/ }))
    await user.click(await screen.findByRole('checkbox', { name: /Copy staging's data again/ }))
    await user.click(screen.getByRole('button', { name: 'Redeploy' }))

    await waitFor(() => expect(sent).toEqual([{ branch: BRANCH, copy_data: true, rebuild: false }]))
  })

  it('should rebuild the images from scratch when the owner asks', async () => {
    mockBranch({ deployed: false, canDeploy: true })
    const sent: unknown[] = []
    server.use(
      http.post(`${API}/api/deployments/:projectId/branches/deploy/`, async ({ request }) => {
        sent.push(await request.json())
        return HttpResponse.json(live, { status: 201 })
      }),
    )
    const { user } = render()

    await user.click(await screen.findByRole('button', { name: /Deploy this branch/ }))
    await user.click(await screen.findByRole('checkbox', { name: /Rebuild images from scratch/ }))
    await user.click(screen.getByRole('button', { name: 'Deploy' }))

    await waitFor(() => expect(sent).toEqual([{ branch: BRANCH, copy_data: false, rebuild: true }]))
  })

  it('should take a branch down once its owner confirms', async () => {
    mockBranch({ deployed: true, canDeploy: true })
    let asked = ''
    server.use(
      http.post(`${API}/api/deployments/:projectId/branches/take-down/`, async ({ request }) => {
        asked = ((await request.json()) as { branch: string }).branch
        return HttpResponse.json({}, { status: 200 })
      }),
    )
    const { user } = render()

    await user.click(await screen.findByRole('button', { name: /Take down/ }))
    expect(await screen.findByText(`Take ${BRANCH} down?`)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Take down' }))

    await screen.findByRole('button', { name: /Redeploy/ })
    expect(asked).toBe(BRANCH)
  })

  it('should show a branch taken down as such, to deploy again with new data', async () => {
    mockBranch({ deployed: true, canDeploy: true, takenDown: true })
    render()

    expect(await screen.findByText('Taken down')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /Deploy this branch/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Take down/ })).not.toBeInTheDocument()
  })
})
