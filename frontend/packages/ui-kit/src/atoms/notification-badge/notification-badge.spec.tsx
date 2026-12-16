/**
 * Three modes on one component, and the interesting part is the
 * boundary between them: what counts as "nothing to print".
 */

import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { NotificationBadge } from './notification-badge'

describe('NotificationBadge', () => {
  it('should render a bare dot when given no content', () => {
    render(<NotificationBadge label="Unread messages" />)

    const badge = screen.getByRole('status', { name: 'Unread messages' })
    expect(badge).toBeEmptyDOMElement()
  })

  it('should render a count as a pill', () => {
    render(<NotificationBadge label="3 unread" count={3} />)

    expect(screen.getByRole('status', { name: '3 unread' })).toHaveTextContent('3')
  })

  it('should fall back to the dot for a zero count', () => {
    // A pill reading "0" says "you have zero things" to somebody who
    // was not asking. Zero is the absence of a badge, not a value of
    // one.
    render(<NotificationBadge label="No unread" count={0} />)

    expect(screen.getByRole('status', { name: 'No unread' })).toBeEmptyDOMElement()
  })

  it('should cap a count past its rollover', () => {
    render(<NotificationBadge label="lots" count={120} />)

    expect(screen.getByRole('status', { name: 'lots' })).toHaveTextContent('99+')
  })

  it('should render text that is not a count', () => {
    render(<NotificationBadge label="3rd on the leaderboard" text="#3" />)

    expect(screen.getByRole('status', { name: '3rd on the leaderboard' })).toHaveTextContent('#3')
  })

  it('should let text win over a count', () => {
    render(<NotificationBadge label="3rd" text="#3" count={9} />)

    expect(screen.getByRole('status', { name: '3rd' })).toHaveTextContent('#3')
  })
})
