import { describe, expect, it } from 'vitest'
import { serviceColor } from '../log-colors'
import { logLevel } from '../log-level'
import { logLineParts } from '../log-line-parts'
import { logTokens } from '../log-tokens'

describe('logLineParts', () => {
  it('should take the container, its time and the message apart', () => {
    expect(logLineParts('backend-1  | 2026-11-21T18:12:03.123456789Z INFO: started')).toEqual({
      container: 'backend-1',
      time: '18:12:03',
      message: 'INFO: started',
    })
  })

  it('should keep a line with neither as its message', () => {
    expect(logLineParts('#5 [web 2/5] RUN npm ci')).toEqual({
      container: '',
      time: '',
      message: '#5 [web 2/5] RUN npm ci',
    })
  })
})

describe('logTokens', () => {
  it('should colour a request line by its parts, its quoted request and timing left plain', () => {
    const kindOf = Object.fromEntries(
      logTokens('INFO: 127.0.0.1 - "GET /health/ HTTP/1.1" 500 in 12ms').map((token) => [token.text, token.kind]),
    )
    expect([kindOf.INFO, kindOf.GET, kindOf['/health/'], kindOf['500']]).toEqual([
      'level-info',
      'method',
      'url',
      'status-server',
    ])
  })

  it('should quiet a build step and its time, and leave versions and sizes plain', () => {
    const tokens = logTokens('#9 24.32 Downloading asgiref-3.13.0-py3-none-any.whl (27 kB)')
    expect(tokens).toEqual([
      { text: '#9 24.32', kind: 'step' },
      { text: ' Downloading asgiref-3.13.0-py3-none-any.whl (27 kB)', kind: 'plain' },
    ])
  })

  it('should keep every character, in order', () => {
    const line = 'WARN: disk at 91% on /var/lib'
    expect(
      logTokens(line)
        .map((token) => token.text)
        .join(''),
    ).toBe(line)
  })
})

describe('logLevel', () => {
  it('should tell errors and warnings from ordinary output', () => {
    expect(['Traceback (most recent call last):', 'WARNING: slow query', 'GET / 200'].map(logLevel)).toEqual([
      'error',
      'warn',
      'info',
    ])
  })
})

describe('serviceColor', () => {
  it('should give each service its own colour and an unknown one a quiet one', () => {
    expect([
      serviceColor('web', ['web', 'db']),
      serviceColor('db', ['web', 'db']),
      serviceColor('other', ['web']),
    ]).toEqual(['cyan.300', 'purple.300', 'slate.400'])
  })
})
