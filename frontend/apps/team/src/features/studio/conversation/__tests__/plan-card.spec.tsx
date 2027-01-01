import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { QuestionAnswer } from '@blacksmith/common'
import { PlanCard } from '../components/plan/plan-card'
import { QuestionsContext } from '../components/question/questions-context'
import type { StudioQuestions } from '../hooks/use-studio-questions'

const PLAN = { plan: '1. Add the login form.\n2. Test the error state.' }
const decided = (fields: Partial<QuestionAnswer>): QuestionAnswer => ({
  questionRef: 'p-1',
  answers: {},
  notes: {},
  isApproved: false,
  note: '',
  isSkipped: false,
  ...fields,
})

function renderCard({ openRefs = ['p-1'], answers = {} as Record<string, QuestionAnswer> } = {}) {
  const answer = vi.fn()
  const skip = vi.fn()
  const value: StudioQuestions = {
    answers,
    openRefs,
    isOpen: (ref) => openRefs.includes(ref),
    isPlanning: true,
    answer,
    skip,
    isSending: () => false,
    isJustAnswered: () => false,
    errorMessage: null,
  }
  render(
    <QuestionsContext.Provider value={value}>
      <PlanCard planRef="p-1" plan={PLAN} />
    </QuestionsContext.Provider>,
  )
  return { answer, skip }
}

describe('PlanCard', () => {
  it('should show the plan and approve it', async () => {
    const { answer } = renderCard()

    expect(screen.getByText('Add the login form.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Approve and build' }))

    expect(answer).toHaveBeenCalledWith('p-1', { approve: true })
  })

  it('should send the plan back with what to change', async () => {
    const { answer } = renderCard()

    await userEvent.click(screen.getByRole('button', { name: 'Keep planning' }))
    expect(screen.getByRole('button', { name: 'Send back' })).toBeDisabled()
    await userEvent.type(screen.getByLabelText('What should change in the plan'), ' Smaller steps ')
    await userEvent.keyboard('{Meta>}{Enter}{/Meta}')

    expect(answer).toHaveBeenCalledWith('p-1', { note: 'Smaller steps' })
  })

  it('should skip the plan', async () => {
    const { skip } = renderCard()

    await userEvent.click(screen.getByRole('button', { name: 'Skip' }))

    expect(skip).toHaveBeenCalledWith('p-1')
  })

  it('should show how the plan was decided once it is settled', async () => {
    renderCard({ openRefs: [], answers: { 'p-1': decided({ note: 'Smaller steps' }) } })

    expect(screen.getByText('Sent back')).toBeInTheDocument()
    // What was asked is in the plan's fold.
    await userEvent.click(screen.getByRole('button', { name: /The plan/ }))
    expect(screen.getByText('You asked: Smaller steps')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Approve and build' })).not.toBeInTheDocument()
  })
})
