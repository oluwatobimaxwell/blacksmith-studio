import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@blacksmith/test-utils'
import { WorkloadGroup } from '../workload-group'
import type { WorkloadRow } from '../../../utils'

const row = (n: number): WorkloadRow =>
  ({
    actor: { id: `a${n}`, name: `Person ${n}`, avatar_url: '' },
    open: 1,
    done: 0,
    openTasks: [{ id: `t${n}`, code: `T-${n}`, title: `Task ${n}` }],
  }) as never

describe('WorkloadGroup', () => {
  it('should list the first five people and everyone in a drawer from See all', async () => {
    const { user } = render(<WorkloadGroup rows={[1, 2, 3, 4, 5, 6].map(row)} sprintId="s1" />)

    expect(screen.queryByText('Person 6')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /See all 6/ }))

    expect(within(await screen.findByRole('dialog')).getByText('Person 6')).toBeInTheDocument()
  })

  it('should offer no See all when everyone fits', () => {
    render(<WorkloadGroup rows={[1, 2].map(row)} sprintId="s1" />)

    expect(screen.queryByRole('button', { name: /See all/ })).not.toBeInTheDocument()
  })
})
