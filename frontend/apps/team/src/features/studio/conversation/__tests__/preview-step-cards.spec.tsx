import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import type { Deployment } from '@blacksmith/api'
import { DeployStepCard } from '../components/preview-step/deploy-step-card'
import { PreviewCheckCard } from '../components/preview-step/preview-check-card'
import { ServerHealthCard } from '../components/preview-step/server-health-card'
import { sessionTarget } from '@/api/hooks/chat'

const { deployment } = vi.hoisted(() => ({ deployment: { current: null as Partial<Deployment> | null } }))

vi.mock('../hooks/use-deploy-step', () => ({ useDeployStep: () => deployment.current }))

const chat = {
  projectId: 'p1',
  target: sessionTarget('p1', 's1'),
  branch: 'feat/pay',
  environments: [],
  openPreviews: vi.fn(),
  openGoLive: vi.fn(),
}

function deploy(over: Partial<Deployment>) {
  deployment.current = {
    id: 'd1',
    branch: 'feat/pay',
    commit_sha: 'abcdef1234',
    commit_message: 'Pay with cards',
    state: 'running',
    stage: 'build',
    stage_service: 'web',
    copies_staging_data: false,
    url: '',
    addresses: [],
    error: '',
    ...over,
  }
}

/** Opens the step line on screen, as a reader clicks it to see its detail. */
async function openStep() {
  await userEvent.click(screen.getByRole('button', { expanded: false }))
}

describe('DeployStepCard', () => {
  it('should show the branch deploying, stage by stage', () => {
    deploy({})
    render(<DeployStepCard chat={chat} deploymentId="" at={null} answer="" isWaiting />)

    expect(screen.getByText('Deploying')).toBeInTheDocument()
    expect(screen.getByText(/feat\/pay/)).toBeInTheDocument()
    expect(screen.getByText(/abcdef1/)).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Deploy stages' })).toBeInTheDocument()
  })

  it('should show where a live deploy serves and open it in Previews', async () => {
    deploy({ state: 'succeeded', stage: 'live', url: 'https://feat-pay.preview.example.com' })
    render(<DeployStepCard chat={chat} deploymentId="" at={null} answer="" isWaiting={false} />)

    expect(screen.getByText('Live')).toBeInTheDocument()
    // Folded once live: where it serves is a click away.
    await openStep()
    expect(screen.getByText('feat-pay.preview.example.com')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Open in Previews/ })).toBeInTheDocument()
  })

  it('should say where a deploy failed, why, and its last lines', () => {
    deploy({ state: 'failed', stage: 'build', error: 'npm ci exited 1' })
    render(
      <DeployStepCard
        chat={chat}
        deploymentId=""
        at={null}
        answer={'Deploy d1 failed.\nIts last lines:\nnpm ERR! missing script'}
        isWaiting={false}
      />,
    )

    expect(screen.getByText('Building web failed')).toBeInTheDocument()
    expect(screen.getByText('npm ci exited 1')).toBeInTheDocument()
    expect(screen.getByText('npm ERR! missing script')).toBeInTheDocument()
  })

  it('should wait on the developer before a first deploy', () => {
    deployment.current = null
    render(<DeployStepCard chat={chat} deploymentId="" at={null} answer="" isWaiting />)

    expect(screen.getByText('Needs your input')).toBeInTheDocument()
  })
})

describe('ServerHealthCard', () => {
  it('should list each server with its problems marked', async () => {
    render(
      <ServerHealthCard
        answer={'Box one (runs Feature): online, runner 1.4.0\n  2 CPUs, load 0.3\n  problem: disk almost full'}
        isWaiting={false}
      />,
    )

    await openStep()
    expect(screen.getByText('Box one')).toBeInTheDocument()
    expect(screen.getByText('disk almost full')).toBeInTheDocument()
    expect(screen.getByText('1 problem')).toBeInTheDocument()
  })
})

describe('PreviewCheckCard', () => {
  it('should name the header that refuses the frame', async () => {
    render(
      <PreviewCheckCard
        answer="https://a.example.com answered 200. It refuses to be shown in the studio (x). The headers that refuse it: x-frame-options: DENY."
        isWaiting={false}
      />,
    )

    expect(screen.getByText('Refuses the frame')).toBeInTheDocument()
    await openStep()
    expect(screen.getByText('x-frame-options: DENY')).toBeInTheDocument()
  })
})
