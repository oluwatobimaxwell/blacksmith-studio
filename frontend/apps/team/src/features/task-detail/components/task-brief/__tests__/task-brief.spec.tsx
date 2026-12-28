import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { TaskBrief } from '../task-brief'

/** The brief reads a description and a created-at, and nothing else. */
function task(description: string): Task {
  return {
    id: 'task-1',
    description,
    created_at: '2026-08-15T00:00:00Z',
  } as Task
}

const BRIEF = [
  '## Context',
  'The login screen has no error state.',
  '',
  '## Outcome',
  'A failed sign-in explains itself.',
  '',
  '## Acceptance criteria',
  '- Wrong password shows a message',
].join('\n')

function renderBrief(description: string) {
  return render(<TaskBrief task={task(description)} beforeCriteria={<div data-testid="slot">the view</div>} />)
}

describe('TaskBrief · the view slot', () => {
  it('should place the view in the acceptance criteria, above them', () => {
    // A drawing of the thing belongs next to the list of what the
    // thing has to do — the criteria are what the reader checks it
    // against.
    const { container } = renderBrief(BRIEF)

    const text = container.textContent ?? ''
    expect(text.indexOf('the view')).toBeGreaterThan(text.indexOf('Acceptance criteria'))
    expect(text.indexOf('the view')).toBeLessThan(text.indexOf('Wrong password shows a message'))
  })

  it('should still show the view when the ticket has no criteria', () => {
    // The slot cannot be tied to a section that may not exist, or a
    // hand-written ticket loses its drawing.
    renderBrief('## Context\nSomething someone typed.')

    expect(screen.getByTestId('slot')).toBeInTheDocument()
  })

  it('should still show the view on a ticket with no headings at all', () => {
    renderBrief('Just a one-liner.')

    expect(screen.getByTestId('slot')).toBeInTheDocument()
  })
})

describe('TaskBrief · folded sections', () => {
  it('should open the first section and fold the rest under their headings', () => {
    renderBrief(BRIEF)

    const expanded = (name: RegExp) => screen.getByRole('button', { name }).getAttribute('aria-expanded')
    expect([expanded(/Context/), expanded(/Outcome/), expanded(/Acceptance criteria/)]).toEqual([
      'true',
      'false',
      'false',
    ])
  })

  it('should fold every section when something comes before the brief', () => {
    render(<TaskBrief task={task(BRIEF)} lead={<div>the intent</div>} />)

    expect(screen.getByRole('button', { name: /Context/ })).toHaveAttribute('aria-expanded', 'false')
  })
})
