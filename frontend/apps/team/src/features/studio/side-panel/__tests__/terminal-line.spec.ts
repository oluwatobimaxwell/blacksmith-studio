import { describe, expect, it } from 'vitest'
import { readableOutput } from '../utils/readable-output'
import { terminalLine } from '../utils/terminal-line'

const colored = (line: string) =>
  terminalLine(line)
    .filter((segment) => segment.color)
    .map((s) => [s.text, s.color])

describe('terminalLine', () => {
  it('should draw a line in the colours the command gave it', () => {
    expect(terminalLine('\u001b[32m✓ saves\u001b[0m done')).toEqual([
      { text: '✓ saves', color: 'green' },
      { text: ' done' },
    ])
  })

  it('should colour git branch status the way git does', () => {
    expect(colored('## feat/sct-001...origin/feat/sct-001 [ahead 1]')).toEqual([
      ['feat/sct-001', 'green'],
      ['origin/feat/sct-001', 'red'],
      [' [ahead 1]', 'yellow'],
    ])
  })

  it('should colour a commit hash, and a status code by what changed', () => {
    expect(colored('a0db075c9 Wire the health check')).toEqual([['a0db075c9', 'yellow']])
    expect(colored(' M api/views.py')[0]).toEqual([' M', 'red'])
    expect(colored('?? api/health.py')[0]).toEqual(['??', 'red'])
    expect(colored('A  api/health.py')[0]).toEqual(['A ', 'green'])
  })

  it('should colour a diff by line', () => {
    expect(colored('+def health(): ...')).toEqual([['+def health(): ...', 'green']])
    expect(colored('-    pass')).toEqual([['-    pass', 'red']])
    expect(colored('@@ -1,3 +1,4 @@')).toEqual([['@@ -1,3 +1,4 @@', 'cyan']])
  })

  it('should colour test results, paths and links within a line', () => {
    expect(colored('PASS api/tests/test_health.py')).toEqual([
      ['PASS', 'green'],
      ['api/tests/test_health.py', 'blue'],
    ])
    expect(colored('see https://example.com/x')).toEqual([['https://example.com/x', 'cyan']])
  })

  it('should keep an error line red around its highlighted words', () => {
    expect(terminalLine('ERROR: could not connect')[1]).toEqual({ text: ': could not connect', color: 'red' })
  })
})

describe('readableOutput', () => {
  it('should keep the colour codes for a view that draws them, and nothing else a terminal acts on', () => {
    expect(readableOutput('\u001b[2K\u001b[31mfail\u001b[0m', { keepColor: true })).toBe('\u001b[31mfail\u001b[0m')
    expect(readableOutput('\u001b[2K\u001b[31mfail\u001b[0m')).toBe('fail')
  })
})
