import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { ConnectorsSection } from '../components/connectors-section'
import { useConnectConnectorAccount, useProjectConnectors } from '@/api/hooks/connectors'

vi.mock('@/api/hooks/connectors', () => ({
  useProjectConnectors: vi.fn(),
  useConnectConnectorAccount: vi.fn(),
  useDisconnectConnectorAccount: () => ({ mutate: vi.fn(), isPending: false }),
}))
vi.mock('@/shared/hooks', () => ({ useCurrentProject: () => ({ project: { can_manage: true } }) }))
vi.mock('@/router/use-build-path', () => ({
  useBuildPath: () => ({ build: () => '/ws/projects/p/settings/connectors' }),
}))

const connector = (name: string, fields = {}) => ({
  id: name,
  name,
  slug: name.toLowerCase(),
  catalogue_key: name.toLowerCase(),
  url: '',
  tools_on: 2,
  tools_total: 3,
  workspace_enabled: true,
  is_enabled: true,
  ...fields,
})

const connect = vi.fn()

describe('ConnectorsSection', () => {
  beforeEach(() => {
    connect.mockReset()
    vi.mocked(useConnectConnectorAccount).mockReturnValue({
      mutate: connect,
      isPending: false,
      isSuccess: false,
    } as never)
  })

  it("should list the chat's connectors and leave out the ones that are off", async () => {
    vi.mocked(useProjectConnectors).mockReturnValue({
      data: [
        connector('DeepWiki'),
        connector('Linear', { is_enabled: false }),
        connector('Sentry', { workspace_enabled: false }),
      ],
    } as never)
    render(<ConnectorsSection projectId="p-1" session={null} />)

    expect(screen.getByText('DeepWiki')).toBeInTheDocument()
    expect(screen.queryByText('Linear')).not.toBeInTheDocument()
    expect(screen.queryByText('Sentry')).not.toBeInTheDocument()
    expect(screen.getByText('2 of 3 tools on')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Manage' })).toHaveAttribute(
      'href',
      '/ws/projects/p/settings/connectors',
    )
  })

  it('should list what an open session loaded, whatever the project has on since', async () => {
    vi.mocked(useProjectConnectors).mockReturnValue({
      data: [connector('DeepWiki'), connector('Linear', { is_enabled: false })],
    } as never)
    render(<ConnectorsSection projectId="p-1" session={[{ name: 'Linear', catalogue_key: 'linear' }]} />)

    expect(screen.getByText('Linear', { selector: 'span' })).toBeInTheDocument()
    expect(screen.queryByText('DeepWiki')).not.toBeInTheDocument()
    expect(screen.getByText(/applies from your next session/)).toBeInTheDocument()
  })

  it('should say, folded, how many sign-ins it waits for', async () => {
    vi.mocked(useProjectConnectors).mockReturnValue({
      data: [connector('Notion', { auth: 'oauth', is_connected: false })],
    } as never)
    render(<ConnectorsSection projectId="p-1" session={null} />)

    await userEvent.click(screen.getByRole('button', { name: /Connectors/, expanded: true }))

    expect(screen.getByText('1 sign-in needed')).toBeInTheDocument()
  })

  it('should say none are on when the project has none', async () => {
    vi.mocked(useProjectConnectors).mockReturnValue({ data: [] } as never)
    render(<ConnectorsSection projectId="p-1" session={null} />)

    expect(screen.getByText('None on for this project')).toBeInTheDocument()
  })

  it('should offer to sign in to a connector its members sign in to, coming back to this page', async () => {
    vi.mocked(useProjectConnectors).mockReturnValue({
      data: [connector('Notion', { auth: 'oauth', is_connected: false })],
    } as never)
    render(<ConnectorsSection projectId="p-1" session={null} />)

    await userEvent.click(screen.getByRole('button', { name: 'Connect Notion' }))

    expect(connect).toHaveBeenCalledWith(
      { path: { project_id: 'p-1', connector_id: 'Notion' }, body: { return_to: '/' } },
      expect.anything(),
    )
  })
})
