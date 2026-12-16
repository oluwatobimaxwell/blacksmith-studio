import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { useUsageEventsFeed } from '@blacksmith/common/queries/billing'
import { UsageDrawer } from '../usage-drawer'

vi.mock('@blacksmith/common/queries/billing', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useUsageEventsFeed: vi.fn(() => ({
    events: [],
    count: 0,
    isLoading: false,
    isError: false,
    hasMore: false,
    isLoadingMore: false,
    loadMore: vi.fn(),
  })),
}))

describe('UsageDrawer', () => {
  it('should not fetch usage until it is opened', () => {
    const { rerender } = render(<UsageDrawer isOpen={false} onClose={vi.fn()} orgId="org-1" />)
    expect(vi.mocked(useUsageEventsFeed)).toHaveBeenLastCalledWith('org-1', { enabled: false })

    rerender(<UsageDrawer isOpen onClose={vi.fn()} orgId="org-1" />)
    expect(vi.mocked(useUsageEventsFeed)).toHaveBeenLastCalledWith('org-1', { enabled: true })
  })

  it('should say there is no usage yet, with no date filter to change', async () => {
    render(<UsageDrawer isOpen onClose={vi.fn()} orgId="org-1" />)

    expect(await screen.findByText('No usage yet')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /last 30 days|date/i })).not.toBeInTheDocument()
  })
})
