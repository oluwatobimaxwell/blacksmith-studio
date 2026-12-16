/**
 * The line under a member's name.
 *
 * The state is the server's — it decides in SQL so the filter, the
 * counts and the rows cannot disagree — and what is left here is the
 * sentence a manager reads. "Quiet for 8d" rather than a timestamp,
 * because somebody scanning a page of these should not be doing
 * arithmetic.
 */
import { describe, expect, it } from 'vitest'
import type { MemberActivity } from '@blacksmith/api'
import { readMember } from '../describe-member'

const NOW = new Date('2026-09-20T12:00:00Z').getTime()
const DAY = 24 * 60 * 60 * 1000

const daysAgo = (days: number) => new Date(NOW - days * DAY).toISOString()

const member = (over: Partial<MemberActivity> = {}): MemberActivity =>
  ({
    user_id: 1,
    member_id: 'm1',
    name: 'Ada Lovelace',
    email: 'ada@x.io',
    state: 'working',
    status: 'active',
    invited_at: daysAgo(30),
    accepted_at: daysAgo(28),
    last_active_at: daysAgo(1),
    calls: 4,
    credits: 40,
    previous_calls: 2,
    previous_credits: 20,
    level: 2,
    projects: [],
    ...over,
  }) as MemberActivity

describe('readMember', () => {
  it('should chase an invite by how long it has gone unanswered', () => {
    const reading = readMember(member({ state: 'invited', status: 'invited', invited_at: daysAgo(9) }), NOW)

    expect(reading.summary).toBe('Invited 9d ago, not accepted')
    expect(reading.days).toBe(9)
  })

  it('should say somebody joined and never started', () => {
    const reading = readMember(member({ state: 'never', last_active_at: null, accepted_at: daysAgo(6) }), NOW)

    expect(reading.summary).toBe('Joined 6d ago, never worked')
  })

  it('should count the quiet from when they were last seen', () => {
    const reading = readMember(member({ state: 'quiet', last_active_at: daysAgo(8) }), NOW)

    expect(reading.summary).toBe('Quiet for 8d')
  })

  it('should say they are at it today without quoting the spend', () => {
    // `calls` is the window's spend, so printing it beside the word
    // "today" reported seven days of calls as one day's work.
    const reading = readMember(member({ state: 'working', last_active_at: daysAgo(0), calls: 40 }), NOW)

    expect(reading.summary).toBe('Working today')
    expect(reading.summary).not.toContain('40')
  })

  it('should take the state from the server rather than guessing it', () => {
    // Eight days without a call, but the server says working — a
    // window the caller asked for, or a rule this page does not own.
    // The row follows the server, because the counts beside it do.
    const reading = readMember(member({ state: 'working', last_active_at: daysAgo(8) }), NOW)

    expect(reading.state).toBe('working')
    expect(reading.summary).toBe('Last worked 8d ago')
  })
})
