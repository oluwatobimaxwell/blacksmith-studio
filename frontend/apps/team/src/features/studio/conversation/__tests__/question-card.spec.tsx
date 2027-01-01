import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { AskedQuestion, QuestionAnswer } from '@blacksmith/common'
import { QuestionCard } from '../components/question/question-card'
import { QuestionsContext } from '../components/question/questions-context'
import type { StudioQuestions } from '../hooks/use-studio-questions'

const PLACE = 'Where should the version line live?'
const PARTS = 'Which parts should show it?'

const one: AskedQuestion = {
  questions: [
    {
      question: PLACE,
      header: 'Place',
      isMulti: false,
      options: [
        { label: 'Inside the switcher (Recommended)', description: 'One edit covers every sidebar.', preview: '' },
        {
          label: 'A new sidebar footer',
          description: 'Touches three layouts.',
          preview: '<SidebarFooter>\n  <Switcher />\n</SidebarFooter>',
        },
      ],
    },
  ],
}

const two: AskedQuestion = {
  questions: [
    ...one.questions,
    {
      question: PARTS,
      header: 'Parts',
      isMulti: true,
      options: ['Version', 'Commit'].map((label) => ({ label, description: '', preview: '' })),
    },
  ],
}

function renderCard(
  question: AskedQuestion,
  { openRefs = ['tu-1'], answers = {} as Record<string, QuestionAnswer> } = {},
) {
  const answer = vi.fn()
  const skip = vi.fn()
  const value: StudioQuestions = {
    answers,
    openRefs,
    isOpen: (ref) => openRefs.includes(ref),
    isPlanning: false,
    answer,
    skip,
    isSending: () => false,
    isJustAnswered: () => false,
    errorMessage: null,
  }
  render(
    <QuestionsContext.Provider value={value}>
      <QuestionCard questionRef="tu-1" question={question} />
    </QuestionsContext.Provider>,
  )
  return { answer, skip }
}

describe('QuestionCard', () => {
  it('should only mark an option when it is clicked, and answer with it once submitted', async () => {
    const { answer } = renderCard(one)

    expect(screen.getByRole('button', { name: 'Submit answers' })).toBeDisabled()
    await userEvent.click(screen.getByRole('radio', { name: /A new sidebar footer/ }))
    expect(answer).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Submit answers' }))

    expect(answer).toHaveBeenCalledWith('tu-1', { answers: { [PLACE]: 'A new sidebar footer' }, annotations: {} })
  })

  it('should show the preview of the option picked', async () => {
    renderCard(one)

    await userEvent.click(screen.getByRole('radio', { name: /A new sidebar footer/ }))

    expect((await screen.findAllByText(/SidebarFooter/)).length).toBeGreaterThan(0)
  })

  it('should show one question at a time, moving on with Next and answering every one on the last', async () => {
    const { answer } = renderCard(two)

    expect(screen.getByText('1 of 2')).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: 'Version' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    await userEvent.click(screen.getByRole('radio', { name: /Inside the switcher/ }))
    await userEvent.type(screen.getByPlaceholderText('Add a note (optional)'), 'Keep it small')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByText('2 of 2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Submit answers' })).toBeDisabled()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Version' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Commit' }))
    await userEvent.click(screen.getByRole('button', { name: 'Submit answers' }))

    expect(answer).toHaveBeenCalledWith('tu-1', {
      answers: { [PLACE]: 'Inside the switcher (Recommended)', [PARTS]: 'Version, Commit' },
      annotations: { [PLACE]: { notes: 'Keep it small' } },
    })
  })

  it('should keep what was picked when going back a question', async () => {
    renderCard(two)

    await userEvent.click(screen.getByRole('radio', { name: /Inside the switcher/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.click(screen.getByRole('button', { name: 'Previous question' }))

    expect(screen.getByRole('radio', { name: /Inside the switcher/ })).toBeChecked()
  })

  it('should let the developer answer in their own words', async () => {
    const { answer } = renderCard(one)

    await userEvent.click(screen.getByRole('radio', { name: 'Other' }))
    await userEvent.type(screen.getByPlaceholderText('Say what you would do instead'), 'Put it in the header')
    await userEvent.keyboard('{Meta>}{Enter}{/Meta}')

    expect(answer).toHaveBeenCalledWith('tu-1', { answers: { [PLACE]: 'Put it in the header' }, annotations: {} })
  })

  it('should skip the questions', async () => {
    const { skip } = renderCard(one)

    await userEvent.click(screen.getByRole('button', { name: 'Skip' }))

    expect(skip).toHaveBeenCalledWith('tu-1')
  })

  it('should show what was chosen once answered, with nothing left to click', async () => {
    renderCard(one, {
      openRefs: [],
      answers: {
        'tu-1': {
          questionRef: 'tu-1',
          answers: { [PLACE]: 'A new sidebar footer' },
          notes: { [PLACE]: 'Soon' },
          isApproved: false,
          note: '',
          isSkipped: false,
        },
      },
    })

    // One line per question, saying what it was answered with; opened, the options and their note.
    expect(screen.getByText('A new sidebar footer')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Place/ }))
    expect(screen.getByText('Note: Soon')).toBeInTheDocument()
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit answers' })).not.toBeInTheDocument()
  })

  it('should say when the questions were skipped', () => {
    renderCard(one, {
      openRefs: [],
      answers: {
        'tu-1': { questionRef: 'tu-1', answers: {}, notes: {}, isApproved: false, note: '', isSkipped: true },
      },
    })

    expect(screen.getAllByText('skipped').length).toBeGreaterThan(0)
  })
})
