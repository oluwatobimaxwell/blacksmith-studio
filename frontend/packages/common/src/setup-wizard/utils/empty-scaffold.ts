import type { StackAnswer } from '../../stack-picker'
import type { ScaffoldChoice } from '../types'

/** No starter code asked about yet. */
export const EMPTY_SCAFFOLD: ScaffoldChoice = {
  projectType: '',
  backendFramework: '',
  frontendFramework: '',
  isAnswered: false,
}

/** The starter code as last reported, answered once it has been touched at all: "write nothing" and "not asked yet"
 *  read the same otherwise. The same choice back is the same object, so a report that changes nothing renders
 *  nothing. */
export function mergeScaffold(was: ScaffoldChoice, stack: StackAnswer, isAnswer: boolean): ScaffoldChoice {
  const next = { ...stack, isAnswered: was.isAnswered || isAnswer }
  const isSame =
    next.projectType === was.projectType &&
    next.backendFramework === was.backendFramework &&
    next.frontendFramework === was.frontendFramework &&
    next.isAnswered === was.isAnswered
  return isSame ? was : next
}
