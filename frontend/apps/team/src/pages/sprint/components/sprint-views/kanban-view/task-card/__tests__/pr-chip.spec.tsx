import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { PrChip } from '../pr-chip'

function task(over: Partial<Task> = {}): Task {
  return {
    id: 't1',
    title: 'Add the reviews endpoint',
    code: 'ATL-7',
    status: 'in_review',
    github_pr_number: 41,
    github_pr_url: 'https://github.com/o/r/pull/41',
    pull_request_status: 'open',
    ...over,
  } as Task
}

describe('PrChip', () => {
  it('should render nothing for a task with no pull request', () => {
    render(
      <PrChip
        task={task({
          github_pr_number: null,
          github_pr_url: '',
          pull_request_status: null,
        })}
      />,
    )

    expect(screen.queryByText(/merged|unmerged|pr/i)).toBeNull()
  })

  it('should show a quiet marker while the PR is open and the work is not done', () => {
    render(<PrChip task={task()} />)

    expect(screen.getByText('PR')).toBeInTheDocument()
    expect(screen.queryByText('Unmerged')).toBeNull()
  })

  it('should say merged once the PR has landed', () => {
    render(<PrChip task={task({ status: 'done', pull_request_status: 'merged' })} />)

    expect(screen.getByText('Merged')).toBeInTheDocument()
  })

  it('should warn when the ticket is done but the PR never merged', () => {
    // The state the product used to create and then forget: the board
    // reads as finished, and the change is not in the repo.
    render(<PrChip task={task({ status: 'done' })} />)

    expect(screen.getByText('Unmerged')).toBeInTheDocument()
  })

  it('should replace the plain PR marker rather than sit beside it', () => {
    // Two chips both saying "there is a PR here" is one chip and a
    // decoration.
    render(<PrChip task={task({ status: 'done' })} />)

    expect(screen.getByText('Unmerged')).toBeInTheDocument()
    expect(screen.queryByText('PR')).toBeNull()
  })
})
