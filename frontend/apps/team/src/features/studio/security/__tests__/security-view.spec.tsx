import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { sessionTarget, useChatMessages } from '@/api/hooks/chat'
import {
  useCreateFixTicket,
  useMuteFindings,
  useScanNow,
  useSecurityFindings,
  useSecurityOverview,
} from '@/api/hooks/security'
import { useCurrentProject } from '@/shared/hooks'
import { threatsMessage } from '../../composer/utils/threats-message'
import { SecurityView } from '../components/security-view'

vi.mock('@/shared/hooks', async (actual) => ({ ...(await actual<object>()), useCurrentProject: vi.fn() }))
vi.mock('@/api/hooks/chat', async (actual) => ({ ...(await actual<object>()), useChatMessages: vi.fn() }))
vi.mock('@/api/hooks/security', () => ({
  useCreateFixTicket: vi.fn(),
  useMuteFindings: vi.fn(),
  useScanNow: vi.fn(),
  useSecurityFindings: vi.fn(),
  useSecurityOverview: vi.fn(),
}))

const OVERVIEW = {
  latest_scan: { id: 's-1', status: 'done', project_map: { files: 0, areas: [], more_areas: 0 } },
  scan_under_way: null,
  open_by_severity: { critical: 1, high: 0, medium: 0, low: 0 },
  by_status: { open: 1, muted: 2, fixed: 0 },
  has_repository: true,
  repository: 'acme/app',
}
const FINDING = {
  id: 'f-1',
  kind: 'dependency',
  tool: 'osv-scanner',
  rule: 'GHSA-5gmw-xhrv-c9v3',
  severity: 'critical',
  status: 'open',
  title: 'Tinypool: Prototype Pollution leads to RCE',
  description: 'Worker options can be polluted.',
  location: { package: 'tinypool', version: '1.1.1', path: 'frontend/package-lock.json', fixed_in: ['2.1.1'] },
  first_seen_at: '2026-11-28T02:31:00Z',
  last_seen_at: null,
  fixed_at: null,
  fix_ticket: null,
}
const TINYPOOL = {
  key: 'frontend/package-lock.json|tinypool',
  title: 'tinypool',
  severity: 'Critical',
  color: 'danger',
  where: 'frontend/package-lock.json',
  findingIds: ['f-1'],
}
const GONE = {
  key: 'f-9',
  title: 'Generic API key committed',
  severity: 'High',
  color: 'ember.500',
  where: 'src/keys.ts:3',
  findingIds: ['f-9'],
}
const mute = vi.fn()

function given(overview: object, findings: object[] = [], said: string[] = []) {
  vi.mocked(useSecurityOverview).mockReturnValue({ data: overview, isLoading: false } as never)
  vi.mocked(useSecurityFindings).mockImplementation(((_: string, status: string) => ({
    data: status === 'open' ? findings : [],
    isLoading: false,
  })) as never)
  vi.mocked(useChatMessages).mockReturnValue({
    messages: said.map((body, index) => ({ id: `m${index}`, body })),
    isLoading: false,
  } as never)
}

const view = (sessionId: string, onPick = vi.fn()) =>
  render(<SecurityView projectId="p-1" target={sessionTarget('p-1', sessionId)} onPick={onPick} />)

describe('SecurityView', () => {
  beforeEach(() => {
    mute.mockReset()
    vi.mocked(useScanNow).mockReturnValue({ mutate: vi.fn(), isPending: false } as never)
    vi.mocked(useCurrentProject).mockReturnValue({
      projectId: 'p-1',
      project: { can_manage: true, can_manage_sprints: true },
    } as never)
    vi.mocked(useMuteFindings).mockReturnValue({ mutate: mute, isPending: false } as never)
    vi.mocked(useCreateFixTicket).mockReturnValue({ mutate: vi.fn(), isPending: false } as never)
  })

  it('should show the scanner beside the threats to fix, listed by how bad under lists that say how many each holds', () => {
    given(OVERVIEW, [FINDING])
    view('s1')

    expect(screen.getByText('Watching')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Scan now' }).length).toBeGreaterThan(0)

    expect(within(screen.getByRole('navigation', { name: 'Threats' })).getByText('Critical')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'tinypool' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Muted' })).toHaveAttribute('aria-description', '2')
  })

  it('should open a threat in a drawer beside the list, add it to the chat from there, and close it', async () => {
    given(OVERVIEW, [FINDING])
    const onPick = vi.fn()
    view('s2', onPick)

    await userEvent.click(screen.getByRole('button', { name: 'tinypool' }))
    const drawer = within(await screen.findByRole('dialog'))
    expect(drawer.getByText('Upgrade 1.1.1 → 2.1.1')).toBeInTheDocument()
    await userEvent.click(drawer.getByRole('button', { name: 'Add to chat' }))
    expect(onPick).toHaveBeenCalledWith(TINYPOOL)

    await userEvent.click(drawer.getByRole('button', { name: /close/i }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('should mute an opened threat once confirmed', async () => {
    given(OVERVIEW, [FINDING])
    view('s3')

    await userEvent.click(screen.getByRole('button', { name: 'tinypool' }))
    await userEvent.click(screen.getByRole('button', { name: 'Mute' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Mute' }))

    expect(mute).toHaveBeenCalledWith(
      { path: { project_id: 'p-1' }, body: { finding_ids: ['f-1'], muted: true, note: '' } },
      expect.anything(),
    )
  })

  it('should let the threats to fix, and those handed to this chat still to fix, be dragged onto the composer', async () => {
    given(OVERVIEW, [FINDING], [threatsMessage([GONE, TINYPOOL], '')])
    view('s5')

    expect(screen.getByRole('button', { name: 'tinypool' })).toHaveAttribute('draggable', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'This chat' }))
    expect(screen.getByRole('button', { name: 'tinypool' })).toHaveAttribute('draggable', 'true')
    expect(screen.getByText('Generic API key committed').closest('[aria-description]')).not.toHaveAttribute('draggable')
  })

  it('should list the threats handed to this chat, saying which are no longer to fix', async () => {
    given(OVERVIEW, [FINDING], [threatsMessage([GONE], 'Fix this'), threatsMessage([TINYPOOL], '')])
    view('s4')

    await userEvent.click(screen.getByRole('button', { name: 'This chat' }))

    expect(screen.getByRole('button', { name: 'tinypool' })).toHaveAttribute(
      'aria-description',
      'Critical · frontend/package-lock.json',
    )
    expect(screen.queryByRole('button', { name: 'Generic API key committed' })).not.toBeInTheDocument()
    expect(screen.getByText('Generic API key committed').closest('[aria-description]')).toHaveAttribute(
      'aria-description',
      'Fixed or muted',
    )
  })

  it('should offer a scan before the first one', () => {
    given({ ...OVERVIEW, latest_scan: null })
    view('s5')

    expect(screen.getByRole('button', { name: 'Scan now' })).toBeInTheDocument()
  })
})
