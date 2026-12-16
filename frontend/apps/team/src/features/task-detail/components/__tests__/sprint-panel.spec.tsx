import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { buildSprint } from '@/__tests__/mocks/fixtures/sprints'
import { SprintPanel, SprintPanelHeader } from '../sprint-panel'

const task = (id: string, code: string, title: string) =>
  ({ id, code, title, status: 'todo', order: 0 }) as unknown as Task
const panel = {
  isOpen: true,
  toggle: () => {},
  close: () => {},
  isLoading: false,
  member: { options: [], hasUnassigned: false, selected: null, setSelected: () => {} },
  tasks: [task('t-1', 'ATL-1', 'Build the login API'), task('t-2', 'ATL-2', 'Wire the login form')],
}

describe('SprintPanel', () => {
  it('should name the sprint in its header, with a way to its page', () => {
    render(
      <SprintPanelHeader sprint={buildSprint({ name: 'Sign-in and accounts' })} sprintHref="/s" onClose={() => {}} />,
    )

    expect(screen.getByRole('link', { name: 'Sign-in and accounts' })).toHaveAttribute('href', '/s')
  })

  it('should list its tickets, the one the page is on marked', () => {
    render(<SprintPanel sprint={buildSprint()} sprintId="s-1" panel={panel} currentTaskId="t-2" />)

    expect(screen.getByText('2 tickets')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Wire the login form/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /Build the login API/ })).not.toHaveAttribute('aria-current')
  })

  it('should say so when the tickets are narrowed to one person and none are theirs', () => {
    const member = { ...panel.member, options: [{ key: 'user:5', name: 'You', isSelf: true }], selected: 'user:5' }
    render(
      <SprintPanel sprint={buildSprint()} sprintId="s-1" panel={{ ...panel, member, tasks: [] }} currentTaskId="t-2" />,
    )

    expect(screen.getByText("None of this sprint's tickets match.")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Whose tickets: You' })).toBeInTheDocument()
    expect(screen.getByText('0 tickets')).toBeInTheDocument()
  })
})
