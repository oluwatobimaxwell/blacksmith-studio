import { parseStepRecord, stepText } from './step-record'

/** The developer's answer to the questions of one `AskUserQuestion` call, or their decision on the plan of one
 *  `ExitPlanMode` call, as an `answer` step keeps it. */
export interface QuestionAnswer {
  /** The call it answers: the `ask` step's ref. */
  questionRef: string
  /** By question: the label chosen, the labels joined by ", ", or their own words. */
  answers: Record<string, string>
  /** By question: what they added beside their answer. */
  notes: Record<string, string>
  /** For a plan: approved, so the agent built it. */
  isApproved: boolean
  /** For a plan: what to change, when it was sent back. */
  note: string
  isSkipped: boolean
}

const texts = (value: unknown, read: (item: unknown) => string): Record<string, string> =>
  Object.fromEntries(
    Object.entries(value && typeof value === 'object' ? value : {})
      .map(([key, item]) => [key, read(item)])
      .filter(([, text]) => text),
  )

/** The answer kept on an `answer` step, or null when the line is not one. */
export function parseQuestionAnswer(line: string): QuestionAnswer | null {
  return questionAnswerOf(parseStepRecord(line))
}

/** The answer an `answer` step's record holds, or null when it names no question. */
export function questionAnswerOf(answer: Record<string, unknown> | null | undefined): QuestionAnswer | null {
  const questionRef = stepText(answer?.question)
  if (!answer || !questionRef) return null
  return {
    questionRef,
    answers: texts(answer.answers, stepText),
    notes: texts(answer.annotations, (note) => stepText((note as Record<string, unknown> | null)?.notes)),
    isApproved: answer.approved === true,
    note: stepText(answer.note),
    isSkipped: answer.skipped === true,
  }
}

/** The answer in words, for a line on the activity log. */
export function questionAnswerText(answer: QuestionAnswer): string {
  if (answer.isSkipped) return 'Skipped'
  if (answer.isApproved) return 'Approved the plan'
  if (answer.note) return `Sent the plan back: ${answer.note}`
  return `Answered: ${Object.values(answer.answers).join('; ')}`
}
