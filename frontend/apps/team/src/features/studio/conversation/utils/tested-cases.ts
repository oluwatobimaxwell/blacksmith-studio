import type { TestingBlock, TurnBlock } from './timeline-types'

/** The test case each testing call of a turn works on, by the call's block id: the case a try on the preview names or
 *  the case marked, and for a try that names none, the case the tester works on next. A try with no case after it is
 *  about no one case yet, and is left out. */
export function testedCases(blocks: readonly TurnBlock[]): Map<string, string> {
  const cases = new Map<string, string>()
  let next = ''
  for (let at = blocks.length - 1; at >= 0; at--) {
    const block = blocks[at]
    if (block?.type !== 'testing') continue
    const named = namedCase(block)
    if (named) next = named
    const caseId = named || (block.step.tool === 'use_preview' ? next : '')
    if (caseId) cases.set(block.id, caseId)
  }
  return cases
}

function namedCase(block: TestingBlock): string {
  const { tool, caseId } = block.step
  return tool === 'use_preview' || tool === 'mark_test_case' ? caseId : ''
}
