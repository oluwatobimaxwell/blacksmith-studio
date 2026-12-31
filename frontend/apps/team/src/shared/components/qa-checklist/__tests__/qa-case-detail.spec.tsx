import { taskTarget } from '@/api/hooks/chat'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { QaCaseDetail } from '../qa-case-detail'
import { TOBI, qaActions, qaMark, qaRecord } from './fixtures'
import { useQaCaseActions } from '../hooks/use-qa-case-actions'

vi.mock('../hooks/use-qa-case-actions', () => ({ useQaCaseActions: vi.fn() }))

const broken = {
  id: 'e1',
  original_name: 'broken.png',
  content_type: 'image/png',
  size: 10,
  url: 'https://x/e1',
  created_at: '',
}

describe('QaCaseDetail', () => {
  beforeEach(() => {
    vi.mocked(useQaCaseActions).mockReturnValue(qaActions())
  })

  it('should ask for the result in words, a pass in one click', async () => {
    const actions = qaActions()
    vi.mocked(useQaCaseActions).mockReturnValue(actions)
    render(<QaCaseDetail target={taskTarget('task-1')} qaCase={qaRecord('u')} />)

    expect(screen.getByText('Did it do what it should?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /It works/ }))

    expect(actions.pass).toHaveBeenCalledWith('u')
  })

  it('should invite proof on a passed case that has none, and clear the pass when chosen again', async () => {
    const actions = qaActions()
    vi.mocked(useQaCaseActions).mockReturnValue(actions)
    render(<QaCaseDetail target={taskTarget('task-1')} qaCase={qaRecord('p', { result: 'passed' })} />)

    expect(screen.getByText('No proof yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add proof' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Passed/ }))

    expect(actions.clear).toHaveBeenCalledWith('p')
  })

  it('should show the proof a pass carries, with a way to add more', () => {
    render(
      <QaCaseDetail target={taskTarget('task-1')} qaCase={qaRecord('p', { result: 'passed', evidence: [broken] })} />,
    )

    expect(screen.getAllByRole('button', { name: 'View broken.png' }).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Add more' })).toBeInTheDocument()
    expect(screen.queryByText('No proof yet')).not.toBeInTheDocument()
  })

  it('should say why a regression check is there and what it was written from', () => {
    const regression = qaRecord('r', {
      kind: 'regression',
      where: '/dashboard',
      why: 'useIntakeForm changed; the Resume card uses it.',
      grounds: ['src/pages/dashboard/resume-card.tsx'],
    })
    render(<QaCaseDetail target={taskTarget('task-1')} qaCase={regression} />)

    expect(screen.getByText('useIntakeForm changed; the Resume card uses it.')).toBeInTheDocument()
    expect(screen.getByText('src/pages/dashboard/resume-card.tsx')).toBeInTheDocument()
    expect(screen.getByText('/dashboard')).toBeInTheDocument()
    expect(screen.getByText(/Regression check/)).toBeInTheDocument()
  })

  it('should show the evidence of a failure, and let whoever is marking take a file back off', async () => {
    const actions = qaActions()
    vi.mocked(useQaCaseActions).mockReturnValue(actions)
    render(
      <QaCaseDetail
        target={taskTarget('task-1')}
        qaCase={qaRecord('f', { result: 'failed', note: 'Nothing saved.', evidence: [broken] })}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'View broken.png' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove broken.png' }))

    expect(actions.dropEvidence).toHaveBeenCalledWith('f', 'e1')
  })

  it('should show many proofs in one compact row, the rest counted, and step through them all in the viewer', async () => {
    const shot = (n: number) => ({ ...broken, id: `e${n}`, original_name: `shot-${n}.png` })
    render(
      <QaCaseDetail
        target={taskTarget('task-1')}
        qaCase={qaRecord('p', { result: 'passed', evidence: [1, 2, 3, 4, 5, 6].map(shot) })}
      />,
    )

    expect(screen.getByRole('button', { name: 'View shot-1.png' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'View shot-4.png' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'View 3 more' }))

    expect(screen.getByText('4 of 6 · shot-4.png')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('5 of 6 · shot-5.png')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(screen.getByText('4 of 6 · shot-4.png')).toBeInTheDocument()
  })

  it("should say who added a case, linking to the project's people", () => {
    render(<QaCaseDetail target={taskTarget('task-1')} qaCase={qaRecord('p', { source: 'person', added_by: TOBI })} />)

    expect(screen.getByText(/Added by/)).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Tobi Sholanke' })[0]).toHaveAttribute(
      'href',
      expect.stringContaining('/settings/members'),
    )
  })

  it('should keep every mark, newest first, with who, folded under History', async () => {
    const marks = [
      qaMark('m2', { result: 'passed' }),
      qaMark('m1', { result: 'failed', note: 'Nothing saved.', evidence: [broken] }),
    ]
    render(<QaCaseDetail target={taskTarget('task-1')} qaCase={qaRecord('h', { result: 'passed', marks })} />)
    await userEvent.click(screen.getByRole('button', { name: /History/ }))

    expect(screen.getByText(/passed it/)).toBeInTheDocument()
    expect(screen.getByText(/failed it/)).toBeInTheDocument()
    expect(screen.getByText('Nothing saved.')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'View broken.png' })).toBeInTheDocument()
    const text = document.body.textContent ?? ''
    expect(text.indexOf('passed it')).toBeLessThan(text.indexOf('failed it'))
  })

  it('should show a new QA round clearing the result as its own entry', () => {
    const marks = [qaMark('m2', { result: 'untested', marked_by: null, cleared_by_round: true }), qaMark('m1')]
    render(<QaCaseDetail target={taskTarget('task-1')} qaCase={qaRecord('c', { marks })} />)

    expect(screen.getByText('A new QA round cleared the result')).toBeInTheDocument()
  })

  it('should say when nobody has run the case yet', () => {
    render(<QaCaseDetail target={taskTarget('task-1')} qaCase={qaRecord('n')} />)

    expect(screen.getByText('Nobody has run this case yet.')).toBeInTheDocument()
  })
})
