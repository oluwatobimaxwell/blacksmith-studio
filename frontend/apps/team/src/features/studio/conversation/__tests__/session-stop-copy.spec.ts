import { describe, expect, it } from 'vitest'
import { sessionStopCopy } from '../utils/session-stop-copy'

describe('sessionStopCopy', () => {
  it('should name the teammate whose sandbox stopped and say the next message starts fresh', () => {
    const copy = sessionStopCopy('unresponsive', 'Maya')

    expect(copy).toContain("Maya's computer stopped responding")
    expect(copy).toContain('saved on the branch')
    expect(copy).toContain('fresh agent computer')
  })

  it('should say a session that lost its worker was stopped for you', () => {
    expect(sessionStopCopy('worker_lost', 'Maya')).toContain(
      'lost its connection while ending, so it was stopped for you',
    )
  })
})
