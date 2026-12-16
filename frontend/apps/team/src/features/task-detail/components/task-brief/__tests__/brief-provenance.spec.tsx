/**
 * The byline at the foot of a ticket.
 *
 * Most tickets here are written by an agent acting for somebody, and
 * the row records both. Signing it with the person had the planner's
 * whole sprint read "Written by <the apprentice>" — work they had not
 * done, on the page they opened to find out what to do.
 */
import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { BriefProvenance } from '../brief-provenance'

/** What the byline used to read, and still would if it read the
 *  legacy field: the person an agent was drafting for. */
const personBrief = { id: 7, name: 'Oluwatobi Sholanke' }

const person = {
  id: '7',
  kind: 'user',
  name: 'Oluwatobi Sholanke',
  initials: 'OS',
  avatar_url: '',
  email: 'tobi@x.io',
  role: '',
}

const agent = {
  id: 'lars',
  kind: 'agent',
  name: 'Lars',
  initials: 'LA',
  avatar_url: '',
  email: '',
  role: 'Staff Engineer',
}

const task = (over: Partial<Task> = {}): Task =>
  ({
    id: 'task-1',
    created_at: '2026-08-15T00:00:00Z',
    created_by: person,
    created_by_user_brief: personBrief,
    ...over,
  }) as Task

describe('BriefProvenance', () => {
  it('should sign a drafted ticket with the agent that wrote it', () => {
    // The row still carries the apprentice it was drafted for, which
    // is what the old byline was reading.
    render(<BriefProvenance task={task({ created_by: agent } as Partial<Task>)} />)

    expect(screen.getByText(/Written by Lars/)).toBeInTheDocument()
    expect(screen.queryByText(/Oluwatobi/)).not.toBeInTheDocument()
  })

  it('should name the role beside the agent', () => {
    render(<BriefProvenance task={task({ created_by: agent } as Partial<Task>)} />)

    expect(screen.getByText(/Written by Lars · Staff Engineer/)).toBeInTheDocument()
  })

  it('should sign a ticket somebody wrote with their name', () => {
    render(<BriefProvenance task={task()} />)

    expect(screen.getByText(/Written by Oluwatobi Sholanke/)).toBeInTheDocument()
  })

  it('should say the system wrote one nobody signed', () => {
    render(<BriefProvenance task={task({ created_by: null } as Partial<Task>)} />)

    expect(screen.getByText(/Written by the system/)).toBeInTheDocument()
  })
})
