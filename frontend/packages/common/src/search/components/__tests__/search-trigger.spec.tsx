/**
 * The sidebar's search affordance.
 *
 * Two things are worth holding. It opens the palette rather than
 * navigating, because the rail's other rows all take you somewhere
 * and this one does not. And it carries the shortcut on its face —
 * that is the reason it sits in the sidebar at all rather than
 * staying an unlabelled icon out on the frame.
 */
import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { NavRail } from '@blacksmith/ui-kit'
import { SearchProvider } from '../../search-provider'
import { SearchTrigger } from '../search-trigger'

function renderTrigger({ isCollapsed = false } = {}) {
  return render(
    <SearchProvider>
      <NavRail isCollapsed={isCollapsed}>
        <SearchTrigger />
      </NavRail>
    </SearchProvider>,
  )
}

describe('SearchTrigger', () => {
  it('should name itself and show how else to reach it', () => {
    renderTrigger()

    expect(screen.getByText('Search')).toBeInTheDocument()
    expect(screen.getByText('⌘K')).toBeInTheDocument()
  })

  it('should not be a link — it opens a palette, it does not navigate', () => {
    renderTrigger()

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('should keep an accessible name once the rail collapses', () => {
    renderTrigger({ isCollapsed: true })

    expect(screen.queryByText('Search')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument()
  })
})
