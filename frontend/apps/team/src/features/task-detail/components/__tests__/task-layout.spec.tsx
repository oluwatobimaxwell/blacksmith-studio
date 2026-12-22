import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { TaskLayout } from '../task-layout'

describe('TaskLayout', () => {
  it('should show the facts in a rail beside the work while it is open', () => {
    render(<TaskLayout main={<p>The brief</p>} rail={<p>Its facts</p>} isRailOpen />)

    expect(screen.getByText('The brief')).toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Task details' })).toHaveTextContent('Its facts')
  })

  it('should leave a ticket with no rail as the work alone', () => {
    render(<TaskLayout main={<p>The brief</p>} isRailOpen={false} />)

    expect(screen.queryByRole('complementary', { name: 'Task details' })).not.toBeInTheDocument()
  })
})
