import { describe, expect, it } from 'vitest'
import type { QuestionAnswer } from '@blacksmith/common'
import { answeredLabels } from '../utils/answered-labels'
import { questionAnswers } from '../utils/question-answers'
import { type TimelineItem, type TurnBlock } from '../utils/timeline-types'

const asked = { questions: [{ question: 'Which?', header: '', isMulti: false, options: [] }] }
const answer: QuestionAnswer = {
  questionRef: 'tu-1',
  answers: { 'Which?': 'A' },
  notes: {},
  isApproved: false,
  note: '',
  isSkipped: false,
}
const turn = (state: string, blocks: TurnBlock[]): TimelineItem => ({
  type: 'turn',
  id: state,
  sourceId: 'r',
  speaker: 'teammate',
  status: 'idle',
  isLive: state === 'running',
  at: '',
  isLatest: true,
  blocks,
})
const question: TurnBlock = { type: 'question', id: 'b1', ref: 'tu-1', question: asked }

describe('questionAnswers', () => {
  it('should keep a question open while its reply is live and nobody has answered it', () => {
    expect(questionAnswers([turn('running', [question])])).toEqual({ answers: {}, openRefs: ['tu-1'] })
  })

  it('should close a question once its answer is on the trail, even in a later part of the turn', () => {
    const answered = questionAnswers([
      turn('running', [question]),
      turn('running', [{ type: 'answer', id: 'b2', answer }]),
    ])

    expect(answered).toEqual({ answers: { 'tu-1': answer }, openRefs: [] })
  })

  it('should not leave a question open on a session that has ended', () => {
    expect(questionAnswers([turn('succeeded', [question])]).openRefs).toEqual([])
  })
})

describe('answeredLabels', () => {
  const item = {
    question: 'Which?',
    header: '',
    isMulti: true,
    options: ['A', 'B', 'C, with a comma'].map((label) => ({ label, description: '', preview: '' })),
  }

  it('should read the labels chosen and their own words apart', () => {
    expect(answeredLabels(item, 'A, B, Something else')).toEqual({ chosen: ['A', 'B'], own: 'Something else' })
  })

  it('should take a label with a comma in it whole', () => {
    expect(answeredLabels(item, 'C, with a comma')).toEqual({ chosen: ['C, with a comma'], own: '' })
  })
})
