import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import ProjectSecurityPage from '../project-security'
import { useCurrentProject } from '@/shared/hooks'
import {
  useCreateFixTicket,
  useMuteFindings,
  useScanNow,
  useSecurityFindings,
  useSecurityOverview,
} from '@/api/hooks/security'
import { useProjectBacklog, useProjectSprints } from '@/api/hooks/sprints'

vi.mock('@/shared/hooks', async (actual) => ({ ...(await actual<object>()), useCurrentProject: vi.fn() }))

vi.mock('@/api/hooks/sprints', async (actual) => ({
  ...(await actual<object>()),
  useProjectBacklog: vi.fn(),
  useProjectSprints: vi.fn(),
}))

vi.mock('@/features/studio-panel/hooks/use-studio-panel', () => ({ useStudioPanel: vi.fn(() => ({ open: vi.fn() })) }))
vi.mock('@/features/studio-panel/components/studio-panel-frame', () => ({
  StudioPanelFrame: ({ children }: { children: ReactNode }) => (
    <section aria-label="Security teammate's chat">{children}</section>
  ),
}))

vi.mock('@/api/hooks/security', () => ({
  useCreateFixTicket: vi.fn(),
  useMuteFindings: vi.fn(),
  useScanNow: vi.fn(),
  useSecurityFindings: vi.fn(),
  useSecurityOverview: vi.fn(),
}))

const SCAN = {
  id: 's-1',
  trigger: 'nightly',
  status: 'done',
  commit_sha: 'abcdef123',
  tool_versions: {},
  counts: { new: 1, fixed: 0 },
  project_map: {
    files: 3,
    areas: [{ path: 'frontend', files: 3, spots: [{ path: 'frontend/package-lock.json', kind: 'packages' }] }],
    more_areas: 0,
  },
  message: '',
  started_at: null,
  ended_at: '2026-11-28T02:31:00Z',
  created_at: '2026-11-28T02:30:00Z',
}
const OVERVIEW = {
  latest_scan: SCAN,
  scan_under_way: null,
  open_by_severity: { critical: 1, high: 0, medium: 0, low: 0 },
  by_status: { open: 1, muted: 0, fixed: 0 },
  has_repository: true,
  repository: 'acme/app',
  settings: { scan_on_push: true, schedule: 'daily' },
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
const mutate = vi.fn()
const mute = vi.fn()
const createTicket = vi.fn()

/** The page as the frame draws it: its inner sidebar beside it. */
function renderCenter(options?: Parameters<typeof render>[1]) {
  return render(<ProjectSecurityPage />, options)
}

function given(overview: object, findings: object[] = []) {
  vi.mocked(useSecurityOverview).mockReturnValue({ data: overview, isLoading: false } as never)
  vi.mocked(useSecurityFindings).mockImplementation(((_: string, status: string) => ({
    data: status === 'open' ? findings : [],
    isLoading: false,
  })) as never)
}

describe('ProjectSecurityPage', () => {
  beforeEach(() => {
    localStorage.clear()
    mutate.mockReset()
    mute.mockReset()
    createTicket.mockReset()
    vi.mocked(useScanNow).mockReturnValue({ mutate, isPending: false } as never)
    vi.mocked(useCurrentProject).mockReturnValue({
      projectId: 'p-1',
      project: { can_manage: true, can_manage_sprints: true },
    } as never)
    vi.mocked(useMuteFindings).mockReturnValue({ mutate: mute, isPending: false } as never)
    vi.mocked(useCreateFixTicket).mockReturnValue({ mutate: createTicket, isPending: false } as never)
    createTicket.mockImplementation((_variables, callbacks) => callbacks.onSuccess({ code: 'PAY-001' }))
    vi.mocked(useProjectSprints).mockReturnValue({
      data: { results: [{ id: 's-1', number: 1, name: 'Sprint 1', status: 'active' }] },
      isLoading: false,
    } as never)
    vi.mocked(useProjectBacklog).mockReturnValue({
      data: { id: 'b-1', number: 0, name: 'Backlog', status: 'planned', is_backlog: true },
      isLoading: false,
    } as never)
  })

  it('should list the threats by how bad, To fix picked among its tabs', () => {
    given(OVERVIEW, [FINDING])
    renderCenter()

    expect(screen.getByRole('tab', { name: /To fix/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getAllByText('Critical').length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: /^tinypool/ })).toBeInTheDocument()
  })

  it('should keep the radar on its own Map tab, over the threats to fix', () => {
    given(OVERVIEW, [FINDING])
    const { unmount } = renderCenter()
    expect(screen.queryByRole('button', { name: 'frontend: 1 open' })).not.toBeInTheDocument()
    unmount()

    renderCenter({ routerEntries: ['/?tab=map'] })

    expect(screen.getByRole('tab', { name: 'Map' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: 'frontend: 1 open' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^tinypool/ })).toBeInTheDocument()
  })

  it('should leave the tabs and the threats out before the first scan', () => {
    given({ ...OVERVIEW, latest_scan: null })
    renderCenter()

    expect(screen.queryByRole('tab', { name: /To fix/ })).not.toBeInTheDocument()
  })

  it('should grade the project, and open a fix on what to upgrade and every issue it clears', async () => {
    given(OVERVIEW, [FINDING])

    renderCenter()
    await userEvent.click(screen.getByRole('link', { name: /^tinypool/ }))

    expect(screen.getByText('Grade D')).toBeInTheDocument()
    expect(await screen.findByText('Upgrade 1.1.1 → 2.1.1')).toBeInTheDocument()
    expect(screen.getAllByText('Tinypool: Prototype Pollution leads to RCE').length).toBeGreaterThan(0)
  })

  it('should write a fix ticket for a fix, or mute it, from its drawer', async () => {
    given(OVERVIEW, [FINDING])

    renderCenter()
    await userEvent.click(screen.getByRole('link', { name: /^tinypool/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Create fix ticket' }))
    const picker = within(await screen.findByRole('dialog', { name: 'Where does the fix ticket go?' }))
    expect(picker.getByLabelText('Sprint')).toHaveValue('b-1')
    await userEvent.click(picker.getByRole('button', { name: 'Create fix ticket' }))
    await userEvent.click(screen.getByRole('button', { name: 'Mute' }))
    const confirm = within(await screen.findByRole('dialog', { name: 'Mute this?' }))
    await userEvent.type(confirm.getByLabelText(/Why/), 'A test key')
    await userEvent.click(confirm.getByRole('button', { name: 'Mute' }))

    expect(createTicket).toHaveBeenCalledWith(
      expect.objectContaining({ body: { finding_ids: ['f-1'], sprint_id: 'b-1' } }),
      expect.anything(),
    )
    expect(mute).toHaveBeenCalledWith(
      expect.objectContaining({ body: { finding_ids: ['f-1'], muted: true, note: 'A test key' } }),
      expect.anything(),
    )
  })

  it('should write a ticket for each fix picked, together, and leave one with a ticket out', async () => {
    const lodash = { ...FINDING, id: 'f-2', location: { ...FINDING.location, package: 'lodash', version: '4.17.20' } }
    const ticketed = {
      ...FINDING,
      id: 'f-3',
      location: { ...FINDING.location, package: 'qs' },
      fix_ticket: { id: 't-1', code: 'PAY-012', title: 'Upgrade qs', sprint_id: 's-9' },
    }
    given(OVERVIEW, [FINDING, lodash, ticketed])

    renderCenter()
    expect(screen.queryByRole('checkbox', { name: 'Select tinypool' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Select' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select tinypool' }))
    await userEvent.click(screen.getByRole('button', { name: 'Select all 2' }))
    await userEvent.click(screen.getByRole('button', { name: 'Create 2 fix tickets' }))
    const picker = within(await screen.findByRole('dialog', { name: 'Where do these 2 fix tickets go?' }))
    await userEvent.selectOptions(picker.getByLabelText('Sprint'), 's-1')
    await userEvent.click(picker.getByRole('button', { name: 'Create fix tickets' }))

    expect(screen.queryByRole('checkbox', { name: 'Select qs' })).toBeNull()
    expect(
      createTicket.mock.calls.map(([variables]) => [variables.body.finding_ids, variables.body.sprint_id]),
    ).toEqual([
      [['f-1'], 's-1'],
      [['f-2'], 's-1'],
    ])
  })

  it("should open a fix's ticket rather than write a second", async () => {
    given(OVERVIEW, [
      { ...FINDING, fix_ticket: { id: 't-1', code: 'PAY-012', title: 'Upgrade tinypool', sprint_id: 's-9' } },
    ])

    renderCenter()
    await userEvent.click(screen.getByRole('link', { name: /^tinypool/ }))

    expect(await screen.findByRole('link', { name: 'Open PAY-012' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Create fix ticket' })).toBeNull()
  })

  it('should leave a member who cannot plan or manage without the actions', async () => {
    given(OVERVIEW, [FINDING])
    vi.mocked(useCurrentProject).mockReturnValue({
      projectId: 'p-1',
      project: { can_manage: false, can_manage_sprints: false },
    } as never)

    renderCenter()
    await userEvent.click(screen.getByRole('link', { name: /^tinypool/ }))

    expect(await screen.findByText('Upgrade 1.1.1 → 2.1.1')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mute' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Create fix ticket' })).toBeNull()
  })

  it("should put the security teammate's chat beside the center for whoever manages the project, and no one else", () => {
    given(OVERVIEW, [FINDING])

    const { unmount } = renderCenter()
    expect(screen.getByRole('region', { name: "Security teammate's chat" })).toBeInTheDocument()
    unmount()

    vi.mocked(useCurrentProject).mockReturnValue({
      projectId: 'p-1',
      project: { can_manage: false, can_manage_sprints: true },
    } as never)
    renderCenter()
    expect(screen.queryByRole('region', { name: "Security teammate's chat" })).not.toBeInTheDocument()
  })

  it('should hand a threat dragged from the sidebar to the chat, with the findings it clears', () => {
    given(OVERVIEW, [FINDING])
    const setData = vi.fn()

    renderCenter()
    fireEvent.dragStart(screen.getByRole('link', { name: /^tinypool/ }), {
      dataTransfer: { setData, effectAllowed: 'all' },
    })

    const [type, carried] = setData.mock.calls[0]!
    expect(type).toBe('application/x-blacksmith-security-threats')
    expect(JSON.parse(carried)).toEqual([
      expect.objectContaining({ title: 'tinypool', severity: 'Critical', findingIds: ['f-1'] }),
    ])
  })

  it('should open the threat the address names, as a link or a threat in the chat does, and close it from there', async () => {
    given(OVERVIEW, [FINDING])

    renderCenter({ routerEntries: [`/?threat=${encodeURIComponent('frontend/package-lock.json|tinypool')}`] })

    expect(await screen.findByText('Upgrade 1.1.1 → 2.1.1')).toBeInTheDocument()
  })

  it('should show a threat on the radar in the folder it was found in', () => {
    given(OVERVIEW, [FINDING])

    renderCenter({ routerEntries: ['/?tab=map'] })

    expect(
      screen.getByRole('group', { name: 'package-lock.json: 1 threat here, the worst critical' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Critical: Tinypool: Prototype Pollution leads to RCE' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'frontend: 1 open' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Code history: clear' })).toBeInTheDocument()
  })

  it('should show a problem in a deployed environment on its slice, and how to fix it', async () => {
    const live = {
      ...FINDING,
      id: 'f-2',
      kind: 'infrastructure',
      tool: 'live-checks',
      rule: 'open-data-port',
      severity: 'high',
      title: 'PostgreSQL is open to the internet',
      description: 'Anyone can try to sign in.',
      location: {
        path: '',
        environment: 'Production',
        environment_kind: 'production',
        service: 'db',
        server: 'box-1',
        fix: 'Bind it to 127.0.0.1.',
      },
    }
    given(
      {
        ...OVERVIEW,
        latest_scan: {
          ...SCAN,
          project_map: {
            ...SCAN.project_map,
            environments: [{ name: 'Production', kind: 'production', services: ['db'] }],
          },
        },
      },
      [live],
    )

    renderCenter({ routerEntries: ['/?tab=map'] })
    await userEvent.click(screen.getByRole('button', { name: 'Production: 1 open' }))
    await userEvent.click(screen.getByRole('link', { name: /^PostgreSQL is open to the internet/ }))
    const fix = within(await screen.findByRole('dialog'))

    expect(fix.getByText('Live infrastructure')).toBeInTheDocument()
    expect(fix.getByText('Bind it to 127.0.0.1.')).toBeInTheDocument()
    expect(fix.getByText('Production · db')).toBeInTheDocument()
  })

  it('should narrow the threats to a folder picked on the radar', async () => {
    given(OVERVIEW, [FINDING])

    renderCenter({ routerEntries: ['/?tab=map'] })
    await userEvent.click(screen.getByRole('button', { name: 'Code history: clear' }))

    expect(screen.getByText(/Nothing to fix in Code history/)).toBeInTheDocument()
  })

  it('should draw the radar from the findings of a scan that kept no map', () => {
    const { project_map: _, ...scan } = SCAN
    given({ ...OVERVIEW, latest_scan: scan }, [FINDING])

    renderCenter({ routerEntries: ['/?tab=map'] })

    expect(screen.getByRole('group', { name: /1 threat here, the worst critical/ })).toBeInTheDocument()
  })

  it('should show what was fixed on its own tab', async () => {
    given(OVERVIEW, [FINDING])

    renderCenter()
    await userEvent.click(screen.getByRole('tab', { name: /Fixed/ }))

    expect(screen.getByText(/Nothing fixed yet/)).toBeInTheDocument()
  })

  it('should offer the first scan of a project never scanned, and start it', async () => {
    given({ ...OVERVIEW, latest_scan: null })

    renderCenter()
    await userEvent.click(screen.getAllByRole('button', { name: 'Scan now' })[0]!)

    expect(screen.getAllByText('Not scanned yet').length).toBeGreaterThan(0)
    expect(mutate).toHaveBeenCalled()
  })

  it('should say there is nothing to scan without a repository', () => {
    given({ ...OVERVIEW, latest_scan: null, has_repository: false })

    renderCenter()

    expect(screen.getByText('Nothing to scan yet')).toBeInTheDocument()
  })

  it('should say why the last scan failed', () => {
    given({ ...OVERVIEW, latest_scan: { ...SCAN, status: 'failed', message: 'The code could not be copied in.' } })

    renderCenter()

    expect(screen.getByText('The code could not be copied in.')).toBeInTheDocument()
  })
})
