import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import type { ProjectMembership } from '@blacksmith/api'
import { TaskAssigneeMenu } from '../task-assignee-menu'

const MEMBERS = [
  { email: 'ama@example.com', user: { id: 7, name: 'Ama Owusu', avatar_url: '' } },
  { email: 'tobi@example.com', user: { id: 9, name: 'Tobi Sholanke', avatar_url: '' } },
] as unknown as ProjectMembership[]

describe('TaskAssigneeMenu', () => {
  it('should show who has the task, and the viewer as You', () => {
    const { rerender } = render(<TaskAssigneeMenu value={7} onChange={vi.fn()} members={MEMBERS} currentUserId={9} />)
    expect(screen.getByRole('button', { name: 'Ama Owusu' })).toBeInTheDocument()

    rerender(<TaskAssigneeMenu value={9} onChange={vi.fn()} members={MEMBERS} currentUserId={9} />)
    expect(screen.getByRole('button', { name: 'You' })).toBeInTheDocument()
  })

  it('should pick someone from the roster, or nobody', async () => {
    const onChange = vi.fn()
    render(<TaskAssigneeMenu value={null} onChange={onChange} members={MEMBERS} currentUserId={9} />)

    await userEvent.click(screen.getByRole('button', { name: 'Unassigned' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: /Ama Owusu/ }))

    expect(onChange).toHaveBeenCalledWith(7)
  })
})
