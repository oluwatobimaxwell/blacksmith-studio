import { afterEach, describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import type { AppAuditEntry } from '@blacksmith/api'
import { act, renderRoute, screen, waitFor, within } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { PageModal } from '@/shared/components/page-modal'
import { Path } from '@/router/paths'
import AppDetailPage from '../app-detail'
import { uploaded } from '../utils/__tests__/fixtures'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const APP = uploaded('acme.roadmap')
const APPS = `${API}/api/organizations/w/apps/`
const AUDIT = `${APPS}${APP.id}/audit/`

function event(id: string, minute: number, overrides: Partial<AppAuditEntry> = {}): AppAuditEntry {
  return {
    id,
    created_at: `2026-12-19T10:${minute}:00Z`,
    action: 'api_call',
    outcome: 'done',
    target: 'GET tickets/',
    details: { count: 74 },
    version: '1.2.0',
    user: 'Ada',
    project: 'Studio',
    ...overrides,
  }
}

const reads = [event('1', 42), event('2', 41)]
const changes = [
  event('3', 40, { action: 'permissions_changed', target: '', details: { granted: ['tickets:read'] } }),
  event('4', 39, { action: 'updated', target: '', details: { from: '1.1.0', to: '1.2.0' } }),
]

afterEach(() => vi.unstubAllGlobals())

describe('App detail audit log', () => {
  it('should show changes first, load the audit drawer on demand and fetch older events at the scroll sentinel', async () => {
    const queries: string[] = []
    let failNextPage = true
    let onIntersection: IntersectionObserverCallback | undefined
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          onIntersection = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    server.use(
      http.get(APPS, () => HttpResponse.json([APP])),
      http.get(`${AUDIT}export/`, () => new HttpResponse(null, { status: 503 })),
      http.get(AUDIT, ({ request }) => {
        const { searchParams } = new URL(request.url)
        const page = Number(searchParams.get('page'))
        const filter = searchParams.has('changes_only') ? 'changes' : searchParams.has('action') ? 'api' : 'all'
        queries.push(`${filter}:${page}`)
        const all = filter === 'all'
        if (all && page === 2 && failNextPage) {
          failNextPage = false
          return HttpResponse.json({ detail: 'Unavailable' }, { status: 503 })
        }
        return HttpResponse.json({
          count: all ? 4 : 2,
          total_pages: all ? 2 : 1,
          page,
          page_size: 2,
          next: all && page === 1 ? `${AUDIT}?page=2` : null,
          results: filter === 'changes' || page === 2 ? changes : reads,
        })
      }),
    )

    const closePage = vi.fn()
    const { user } = renderRoute(
      [
        {
          path: Path.AppDetail,
          element: (
            <PageModal title="Apps" onClose={closePage}>
              <AppDetailPage />
            </PageModal>
          ),
        },
      ],
      { initialEntries: ['/w/apps/acme.roadmap'] },
    )
    expect(await screen.findByText('Updated to v1.2.0')).toBeInTheDocument()
    expect(screen.getByText('Permissions changed')).toBeInTheDocument()
    expect(screen.queryByText('GET tickets/')).not.toBeInTheDocument()
    expect(queries).toEqual(['changes:1'])

    const trigger = screen.getByRole('button', { name: 'View audit log' })
    await user.click(trigger)
    const log = within(await screen.findByRole('dialog', { name: /Audit log/ }))
    const group = await log.findByText('2 calls')
    await user.click(group)
    expect(group.closest('details')).toHaveAttribute('open')
    expect(group.closest('details')).toHaveAttribute('open')
    expect(log.getAllByText('Called Studio')).toHaveLength(2)
    expect(queries).toEqual(['changes:1', 'all:1'])

    await waitFor(() => expect(onIntersection).toBeDefined())
    act(() => onIntersection?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver))
    const retry = await log.findByRole('button', { name: 'Retry' })
    expect(log.getByText('Couldn’t load more audit events.')).toBeInTheDocument()
    expect(log.getByText('2 calls')).toBeInTheDocument()
    await user.click(retry)
    expect(await log.findByText('Permissions changed')).toBeInTheDocument()
    expect(queries.filter((query) => query.startsWith('all:'))).toEqual(['all:1', 'all:2', 'all:2'])

    await user.click(log.getByRole('button', { name: 'Export CSV' }))
    expect(await log.findByText('Couldn’t export the audit log. Try again.')).toBeInTheDocument()
    expect(log.getByText('Permissions changed')).toBeInTheDocument()

    await user.click(log.getByRole('button', { name: 'Changes' }))
    expect(log.getByRole('button', { name: 'Changes', pressed: true })).toBeInTheDocument()
    expect(log.queryByText('2 calls')).not.toBeInTheDocument()
    expect(queries.filter((query) => query === 'changes:1')).toHaveLength(1)

    await user.click(log.getByRole('button', { name: 'API calls' }))
    expect(await log.findByText('2 calls')).toBeInTheDocument()
    expect(queries).toContain('api:1')
    expect(log.queryByText('Permissions changed')).not.toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /Audit log/ })).not.toBeInTheDocument())
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(closePage).not.toHaveBeenCalled()
  })
})
