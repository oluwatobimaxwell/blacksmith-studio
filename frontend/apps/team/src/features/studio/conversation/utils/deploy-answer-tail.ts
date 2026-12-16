const TAIL = '\nIts last lines:\n'

/** The last lines of the log a failed deploy's answer ends with; '' when it has none. */
export function deployAnswerTail(answer: string): string {
  const at = answer.indexOf(TAIL)
  return at < 0 ? '' : answer.slice(at + TAIL.length).trim()
}
