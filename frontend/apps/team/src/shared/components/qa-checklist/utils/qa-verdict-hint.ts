/** The one line under the verdict's two answers: what choosing the standing one again does; none before a mark. */
export function qaVerdictHint({ isPassed, isFailed }: { isPassed: boolean; isFailed: boolean }): string {
  if (isPassed) return 'Choose Passed again to clear it.'
  if (isFailed) return 'Choose Failed again to change what went wrong.'
  return ''
}
