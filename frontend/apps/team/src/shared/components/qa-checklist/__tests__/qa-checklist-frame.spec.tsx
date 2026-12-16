import { taskTarget } from '@/api/hooks/chat'
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { TOBI, checklist, qaCase } from './fixtures'
import { QaChecklistFrame } from '../qa-checklist-frame'

describe('QaChecklistFrame', () => {
  it('should list the cases with how many have passed', () => {
    render(
      <QaChecklistFrame target={taskTarget('task-1')} qa={checklist()} selectedCaseId={null} onSelectCase={vi.fn()} />,
    )

    expect(screen.getByText('1 of 2 passed · 1 to test')).toBeInTheDocument()
    expect(screen.getByText('Case b')).toBeInTheDocument()
  })

  it('should open a case in the side panel when it is picked', async () => {
    const onSelectCase = vi.fn()
    render(
      <QaChecklistFrame
        target={taskTarget('task-1')}
        qa={checklist()}
        selectedCaseId={null}
        onSelectCase={onSelectCase}
      />,
    )

    await userEvent.click(screen.getByText('Case b'))

    expect(onSelectCase).toHaveBeenCalledWith('b')
  })

  it('should say who last marked a case', () => {
    const qa = checklist({
      cases: [qaCase('m', { result: 'passed', marked_by: TOBI, marked_at: new Date().toISOString() })],
    })
    render(<QaChecklistFrame target={taskTarget('task-1')} qa={qa} selectedCaseId={null} onSelectCase={vi.fn()} />)

    expect(screen.getByText(/Tobi Sholanke ·/)).toBeInTheDocument()
  })

  it('should let anyone add a case while the ticket is open', () => {
    render(
      <QaChecklistFrame
        target={taskTarget('task-1')}
        qa={checklist({ cases: [], progress: { total: 0, passed: 0, failed: 0, left: 0 } })}
        selectedCaseId={null}
        onSelectCase={vi.fn()}
      />,
    )

    expect(screen.getByText('No test cases yet')).toBeInTheDocument()
    expect(screen.getByText('Add a test case')).toBeInTheDocument()
  })
})
