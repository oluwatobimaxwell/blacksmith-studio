/**
 * Nothing here yet, in a panel somebody opened on purpose.
 *
 * The four tabs on a ticket had four answers to the same question,
 * and switching between them on an untouched ticket showed all four.
 * What this holds is the shape they now share, and the one thing that
 * varies: a panel with something to do about it says so, and the
 * three that fill themselves as the work happens do not.
 */
import { describe, expect, it } from 'vitest'
import { Stamp } from 'lucide-react'
import { render, screen } from '@blacksmith/test-utils'
import { Button } from '@blacksmith/ui-kit'
import { PanelEmpty } from '../panel-empty'

describe('PanelEmpty', () => {
  it('should say what is missing and what would put it here', () => {
    render(
      <PanelEmpty
        icon={<Stamp size={20} aria-hidden />}
        title="No reviews yet"
        description="Every pass Lars makes shows up here."
      />,
    )

    expect(screen.getByText('No reviews yet')).toBeInTheDocument()
    expect(screen.getByText('Every pass Lars makes shows up here.')).toBeInTheDocument()
  })

  it('should carry an action where the reader has one', () => {
    render(
      <PanelEmpty
        icon={<Stamp size={20} aria-hidden />}
        title="No comments yet"
        description="Start the discussion."
        action={<Button size="sm">Add comment</Button>}
      />,
    )

    expect(screen.getByRole('button', { name: 'Add comment' })).toBeInTheDocument()
  })

  it('should offer nothing where there is nothing to offer', () => {
    // Most of these fill themselves as the work happens. A button
    // that only says "wait" is worse than no button.
    render(
      <PanelEmpty
        icon={<Stamp size={20} aria-hidden />}
        title="No activity yet"
        description="Status changes show up here."
      />,
    )

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
