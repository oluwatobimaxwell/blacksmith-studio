import { describe, expect, it } from 'vitest'
import { withStep } from '../utils/turn-blocks'
import { hasOutput, toolSummary } from '../../side-panel/utils/tool-summary'

const call = (name: string, tool: string, detail = '') =>
  JSON.stringify({ name, catalogue_key: name.toLowerCase(), tool, detail })

describe('a call to a connector in the chat', () => {
  it('should read as the service, then the tool and what it was about, its output to open', () => {
    const [work] = withStep([], 'r1', {
      seq: 1,
      line: call('DeepWiki', 'read_wiki_structure', 'org/repo'),
      kind: 'connector',
      at: null,
      ref: 'toolu_1',
    })

    const step = work?.type === 'work' ? work.steps[0]! : null
    expect(step?.action).toBe('DeepWiki · read wiki structure')
    expect(step?.target?.name).toBe('org/repo')
    expect(step && hasOutput(step)).toBe(true)
  })

  it("should name the connectors used in the work's summary", () => {
    const blocks = [
      { seq: 1, line: 'reading `a.py`', kind: 'step' as const, at: null, ref: '' },
      { seq: 2, line: call('DeepWiki', 'ask_question'), kind: 'connector' as const, at: null, ref: 'x' },
      { seq: 3, line: call('Linear', 'list_issues'), kind: 'connector' as const, at: null, ref: 'y' },
    ].reduce((built, step) => withStep(built, 'r1', step), [] as ReturnType<typeof withStep>)

    const work = blocks[0]
    expect(work?.type === 'work' && toolSummary(work.steps)).toBe('Read 1 file, used DeepWiki and Linear')
  })
})
