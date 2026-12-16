import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { ReviewChip } from '../review-chip'

describe('ReviewChip', () => {
  it('should render nothing before any review has posted', () => {
    render(<ReviewChip result={null} />)

    expect(screen.queryByText(/approved|changes|reviewing/i)).toBeNull()
  })

  it('should read as approved only when the reviewer actually read it', () => {
    render(<ReviewChip result="approved" />)

    expect(screen.getByText('Approved')).toBeInTheDocument()
  })

  it('should not call an unfinished review approved or in-flight', () => {
    // The bug this guards, at the surface the apprentice sees. An
    // `incomplete` round means Lars fell over: it must not borrow the
    // approval wording (they'd think they were clear to close) and it
    // must not read as "Reviewing" (they'd sit waiting for a pass that
    // is never coming). Before the fix it fell through to "Reviewing".
    render(<ReviewChip result="incomplete" />)

    expect(screen.getByText('Not reviewed')).toBeInTheDocument()
    expect(screen.queryByText('Approved')).toBeNull()
    expect(screen.queryByText('Reviewing')).toBeNull()
  })

  it('should say changes when the reviewer asked for them', () => {
    render(<ReviewChip result="changes_requested" />)

    expect(screen.getByText('Changes')).toBeInTheDocument()
  })

  it('should say reviewing while the pass is still running', () => {
    render(<ReviewChip result="pending" />)

    expect(screen.getByText('Reviewing')).toBeInTheDocument()
  })
})
