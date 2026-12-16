/**
 * The ledger row, and the call behind it.
 *
 * The row says what was spent. What somebody asks when a bill
 * surprises them — how much the call had to read, who it was for —
 * was recorded and had no way to reach them until the row opened.
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { UsageHistoryEvent } from '@blacksmith/api'
import { UsageHistoryList } from '../components/usage-history-list'

function event(over: Partial<UsageHistoryEvent> = {}): UsageHistoryEvent {
  return {
    id: '3f1c2d3e-4a5b-4c6d-8e7f-0a1b2c3d4e5f',
    created_at: '2026-09-14T14:04:00Z',
    kind: 'code_review',
    label: 'Code review',
    credits_charged: 148,
    project_name: 'Mentorship platform',
    member_name: 'Ada Nwosu',
    input_tokens: 1200,
    output_tokens: 340,
    cached_input_tokens: 0,
    cache_creation_input_tokens: 0,
    ...over,
  }
}

function renderList(events: UsageHistoryEvent[]) {
  return render(<UsageHistoryList events={events} hasMore={false} isLoadingMore={false} onLoadMore={vi.fn()} />)
}

describe('UsageHistoryList', () => {
  it('should open the call that was clicked', async () => {
    const { user } = renderList([
      event(),
      event({ id: 'b2c3d4e5-6f70-4812-9a3b-4c5d6e7f8091', label: 'Agent turn', credits_charged: 37 }),
    ])

    await user.click(screen.getByRole('button', { name: /Agent turn, 37 credits/i }))

    // The row carries the label too, so the dialog is found by what
    // it is named rather than by the words on it.
    expect(await screen.findByRole('dialog', { name: /Agent turn/ })).toBeInTheDocument()
    expect(screen.getByText('37 credits')).toBeInTheDocument()
  })

  it('should say how much the call read and wrote', async () => {
    const { user } = renderList([event()])

    await user.click(screen.getByRole('button', { name: /Code review/i }))

    expect(await screen.findByText('1,200')).toBeInTheDocument()
    expect(screen.getByText('340')).toBeInTheDocument()
    expect(screen.getByText('1,540 tokens in total')).toBeInTheDocument()
  })

  it('should leave out a cache the call never touched', async () => {
    const { user } = renderList([event()])

    await user.click(screen.getByRole('button', { name: /Code review/i }))

    await screen.findByText('Tokens in')
    expect(screen.queryByText('Read from cache')).not.toBeInTheDocument()
    expect(screen.queryByText('Written to cache')).not.toBeInTheDocument()
  })

  it('should count a cached read into the total', async () => {
    const { user } = renderList([event({ cached_input_tokens: 800, cache_creation_input_tokens: 64 })])

    await user.click(screen.getByRole('button', { name: /Code review/i }))

    expect(await screen.findByText('Read from cache')).toBeInTheDocument()
    expect(screen.getByText('800')).toBeInTheDocument()
    expect(screen.getByText('2,404 tokens in total')).toBeInTheDocument()
  })

  it('should own up to a call nobody triggered', async () => {
    // Background work — a nightly summary — has no member and often
    // no project. Blank cells would read as missing data.
    const { user } = renderList([event({ member_name: null, project_name: null })])

    await user.click(screen.getByRole('button', { name: /Code review/i }))

    expect(await screen.findByText('System')).toBeInTheDocument()
    expect(screen.getByText('None')).toBeInTheDocument()
  })
})
