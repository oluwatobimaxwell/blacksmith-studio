/**
 * What a piece of agent work is doing, while it is doing it.
 *
 * Whatever sits above this could say work was happening and how long
 * it had been happening for. It could not distinguish an agent three
 * files into a careful read from one wedged on a container that never
 * came up, and those look identical for minutes at a time.
 *
 * Shared by the review drawer and the run studio — so it is tested
 * once, here, rather than once per surface.
 */
import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { ActivityLog } from '../activity-log'
import { stepKindOf } from '../step-kind'
import { stepParts } from '../step-parts'
import { stepSpans } from '../step-spans'

describe('ActivityLog', () => {
  it('should show every step it was given', () => {
    render(
      <ActivityLog
        steps={[
          { seq: 1, line: 'starting the sandbox' },
          { seq: 2, line: 'reading `api/views.py`' },
        ]}
      />,
    )

    expect(screen.getByText('Starting the sandbox')).toBeInTheDocument()
    expect(screen.getByText('views.py')).toBeInTheDocument()
    expect(screen.getByText('api')).toBeInTheDocument()
    expect(screen.getByText('2 steps')).toBeInTheDocument()
  })

  it('should show the newest step as happening only while the work is live', () => {
    const steps = [
      { seq: 1, line: 'reading `a.py`' },
      { seq: 2, line: 'editing `a.py`' },
    ]

    const { container, rerender } = render(<ActivityLog steps={steps} isLive />)
    expect(container.querySelectorAll('.chakra-spinner')).toHaveLength(1)

    rerender(<ActivityLog steps={steps} />)
    expect(container.querySelectorAll('.chakra-spinner')).toHaveLength(0)
  })

  it('should render nothing when the read has not said anything yet', () => {
    // An empty box under a state line that already says what is
    // happening is worse than no box.
    render(<ActivityLog steps={[]} />)

    expect(screen.queryByText('Activity')).not.toBeInTheDocument()
  })
})

describe('stepSpans', () => {
  it('should separate the path from the sentence around it', () => {
    expect(stepSpans('reading `api/views.py`')).toEqual([
      { text: 'reading ', code: false },
      { text: 'api/views.py', code: true },
    ])
  })

  it('should read an unclosed span as prose', () => {
    // Being wrong about a line we only display should cost its
    // typeface, not its text.
    expect(
      stepSpans('checking `npm test')
        .map((span) => span.text)
        .join(''),
    ).toBe('checking npm test')
  })

  it('should drop the empty pieces splitting leaves behind', () => {
    expect(stepSpans('`views.py`')).toEqual([{ text: 'views.py', code: true }])
  })
})

describe('stepKindOf', () => {
  it('should read what a step did off its verb', () => {
    expect(stepKindOf('reading `a.py`')).toBe('read')
    expect(stepKindOf('looking at `a.py`')).toBe('read')
    expect(stepKindOf('searching for `useState`')).toBe('search')
    expect(stepKindOf('running `npm test`')).toBe('command')
    expect(stepKindOf('checking `npm test`')).toBe('command')
    expect(stepKindOf('writing `a.py`')).toBe('change')
    expect(stepKindOf('editing `a.py`')).toBe('change')
    expect(stepKindOf('starting the sandbox')).toBe('setup')
    expect(stepKindOf('Used `view whiteboard`')).toBe('tool')
  })
})

describe('stepParts', () => {
  it('should split a file into its name and folder', () => {
    expect(stepParts('reading `apps/sprints/models/task_run.py`')).toEqual({
      action: 'Reading',
      target: { name: 'task_run.py', context: 'apps/sprints/models', full: 'apps/sprints/models/task_run.py' },
    })
  })

  it('should keep a command, a pattern or a bare name whole', () => {
    for (const code of ['python manage.py test', '**/tests_run_progress.py', 'views.py']) {
      expect(stepParts(`checking \`${code}\``).target).toEqual({ name: code, context: '', full: code })
    }
  })

  it('should have no target for a step that names nothing', () => {
    expect(stepParts('starting the sandbox')).toEqual({ action: 'Starting the sandbox', target: null })
  })
})

describe('ActivityStepIcon', () => {
  it('should not fill a change that is still happening, so its spinner shows', () => {
    const { container } = render(<ActivityLog steps={[{ seq: 1, line: 'editing `a.py`' }]} isLive />)

    // The spinner stands in for the icon: no pencil drawn over or under it.
    expect(container.querySelector('.chakra-spinner')).toBeInTheDocument()
    expect(container.querySelector('svg')).toBeNull()
  })
})
