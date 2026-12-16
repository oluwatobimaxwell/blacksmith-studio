import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { TaskViews } from '../task-views'

describe('TaskViews', () => {
  it('should list the views filed against this task', async () => {
    /* The point of filing: a mockup drawn for this task is findable
     * from the task, not several hundred messages back in whichever
     * thread it came up in. */
    render(<TaskViews taskId="task-1" isReadOnly={false} />)
    expect(await screen.findByText('Service topology')).toBeInTheDocument()
  })

  it('should let the reader unfile one', async () => {
    render(<TaskViews taskId="task-1" isReadOnly={false} />)
    await screen.findByText('Service topology')
    expect(screen.getByRole('button', { name: /actions/ })).toBeInTheDocument()
  })

  it('should not offer to unfile on a read-only task', async () => {
    render(<TaskViews taskId="task-1" isReadOnly />)
    await screen.findByText('Service topology')
    await waitFor(() => expect(screen.queryByRole('button', { name: /actions/ })).toBeNull())
  })
})
