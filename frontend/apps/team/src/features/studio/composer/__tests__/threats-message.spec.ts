import { describe, expect, it } from 'vitest'
import { threatsInMessage, threatsMessage } from '../utils/threats-message'

const TINYPOOL = {
  key: 'lock|tinypool',
  title: 'tinypool',
  severity: 'Critical',
  color: 'danger',
  where: 'frontend/package-lock.json',
  findingIds: ['f-1', 'f-2'],
}

describe('threatsMessage', () => {
  it('should ask for the fix skill with each threat and its findings, then what was written', () => {
    expect(threatsMessage([TINYPOOL], 'Keep the major version')).toBe(
      '/fix-threats\n\nFix these threats:\n- Critical: tinypool in frontend/package-lock.json (findings f-1, f-2)\n\nKeep the major version',
    )
  })

  it('should keep a command already written, and leave a message with no threats as it is', () => {
    expect(threatsMessage([TINYPOOL], '/triage-threats').startsWith('/triage-threats\n\nFix these threats:')).toBe(true)
    expect(threatsMessage([], ' Hello ')).toBe('Hello')
  })
})

describe('threatsInMessage', () => {
  it('should read back the threats a message handed over, and leave the words around them', () => {
    const sent = threatsMessage(
      [
        TINYPOOL,
        {
          ...TINYPOOL,
          title: 'Missing User Instruction',
          severity: 'High',
          where: 'Dockerfile:72',
          findingIds: ['f-3'],
        },
      ],
      'fix this',
    )
    const { threats, text } = threatsInMessage(sent)
    expect(threats.map((threat) => [threat.key, threat.severity, threat.title, threat.where, threat.color])).toEqual([
      ['f-1', 'Critical', 'tinypool', 'frontend/package-lock.json', 'danger'],
      ['f-3', 'High', 'Missing User Instruction', 'Dockerfile:72', 'ember.500'],
    ])
    expect(threats[0]?.findingIds).toEqual(['f-1', 'f-2'])
    expect(text).toBe('/fix-threats\n\nfix this')
  })

  it('should leave a message that hands over no threats as it is', () => {
    expect(threatsInMessage('Fix these threats:\nnot a threat')).toEqual({
      threats: [],
      text: 'Fix these threats:\nnot a threat',
    })
  })
})
