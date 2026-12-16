/** Where a ticket's QA stands, in a few words, wherever its stage is drawn: "No test cases yet", "All 4 passed",
 *  "1 failed", "2 of 4 passed". */
export function qaStageValue({ total, passed, failed }: { total: number; passed: number; failed: number }): string {
  if (!total) return 'No test cases yet'
  if (passed === total) return `All ${total} passed`
  if (failed) return `${failed} failed`
  return `${passed} of ${total} passed`
}
