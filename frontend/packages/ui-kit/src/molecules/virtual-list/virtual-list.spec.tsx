/**
 * `VirtualList`, in the one state that used to lose the whole list.
 *
 * The virtualiser computes no range while its scroll container
 * measures zero — which is what a tab panel hidden with
 * `display: none` measures, and what jsdom reports for everything.
 * A list that has items has to render some of them regardless.
 */
import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { VirtualList } from './virtual-list'

const rows = Array.from({ length: 30 }, (_, i) => ({
  key: `row-${i}`,
  label: `Row ${i + 1}`,
}))

function renderList(items = rows) {
  return render(
    <VirtualList
      items={items}
      getItemKey={(row) => row.key}
      estimateSize={40}
      maxH="200px"
      renderItem={(row) => <span>{row.label}</span>}
    />,
  )
}

describe('VirtualList', () => {
  it('should render rows even when the container has no size', () => {
    renderList()

    expect(screen.getByText('Row 1')).toBeInTheDocument()
  })

  it('should stop short of the whole list while it cannot measure', () => {
    // The fallback is a screenful, not a bypass of virtualisation —
    // rendering all thirty thousand rows of a long feed is the cost
    // the component exists to avoid.
    renderList()

    expect(screen.queryByText('Row 30')).not.toBeInTheDocument()
  })

  it('should render nothing at all when there is nothing to show', () => {
    renderList([])

    expect(screen.queryByText(/^Row/)).not.toBeInTheDocument()
  })
})
