import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { InnerSidebarItem } from '../inner-sidebar-item'

function row(meta?: string) {
  render(
    <ul>
      <InnerSidebarItem to="/w1/projects/p1/sprints/s1" label="Payments" code="S04" meta={meta} isActive={false} />
    </ul>,
  )
}

describe('InnerSidebarItem', () => {
  it('should keep the row to its name, and say the rest in a tooltip on hover', async () => {
    row('Day 3 of 10')

    expect(screen.queryByText('Day 3 of 10')).not.toBeInTheDocument()
    await userEvent.hover(screen.getByRole('link', { name: /Payments/ }))

    expect(await screen.findByRole('tooltip')).toHaveTextContent('PaymentsDay 3 of 10')
  })

  it('should open no tooltip for a row with nothing more to say', async () => {
    row()

    await userEvent.hover(screen.getByRole('link', { name: /Payments/ }))

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})
