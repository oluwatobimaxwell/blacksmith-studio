import type { QaCase, QaEvidence } from '@blacksmith/api'
import type { TestingStep } from '@blacksmith/common'

const NONE: QaEvidence[] = []

/** The screenshots kept with this mark: its own entry in the case's history, so an older card keeps its own after the
 *  case is marked again. A run from before marks named their entry finds the newest one with its result (and, for a
 *  failure, its note: the checklist keeps a note only with a failure). */
export function markEvidence(qaCase: QaCase | undefined, step: TestingStep, markId: string): QaEvidence[] {
  const isSame = (note: string) => step.result !== 'failed' || note === step.note
  const mark = qaCase?.marks.find((each) =>
    markId ? each.id === markId : each.result === step.result && isSame(each.note),
  )
  return mark?.evidence ?? NONE
}
