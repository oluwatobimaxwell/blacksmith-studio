import type { MemberActivity } from '@blacksmith/api'

const DAY_MS = 24 * 60 * 60 * 1000

/** What the database decided this row is. Four states, because they
 *  need four different things: an invite chased, a first session, a
 *  nudge, or nothing at all. */
export type MemberState = 'invited' | 'never' | 'quiet' | 'working'

export interface MemberReading {
  state: MemberState
  /** Days since they were last seen, or since they were invited. */
  days: number
  /** The line under their name. */
  summary: string
}

/**
 * The line under a member's name, in the words a manager would use.
 *
 * The state is the server's — it decides in SQL, so the filter, the
 * counts and the rows can never disagree about who is quiet. What is
 * left here is the sentence, which is presentation.
 *
 * `last_active_at` is when they last did something: moved a ticket,
 * pushed to a pull request, answered a review, said something, sat on
 * a call. It is not what they spent — `calls` is the window's spend,
 * and the two answer different questions.
 */
export function readMember(
  row: Pick<MemberActivity, 'state' | 'invited_at' | 'accepted_at' | 'last_active_at'>,
  now: number = Date.now(),
): MemberReading {
  const state = (row.state as MemberState) ?? 'working'

  if (state === 'invited') {
    const days = daysSince(row.invited_at, now)
    return {
      state,
      days,
      summary: days > 0 ? `Invited ${days}d ago, not accepted` : 'Invited today',
    }
  }

  if (state === 'never') {
    const days = daysSince(row.accepted_at, now)
    return {
      state,
      days,
      summary: days > 0 ? `Joined ${days}d ago, never worked` : 'Joined today',
    }
  }

  const days = daysSince(row.last_active_at, now)
  if (state === 'quiet') {
    return { state, days, summary: `Quiet for ${days}d` }
  }

  return {
    state: 'working',
    days,
    // Not the call count: that is the window's spend, and printing
    // seven days of it beside the word "today" was a number nobody
    // could act on.
    summary: days === 0 ? 'Working today' : `Last worked ${days}d ago`,
  }
}

function daysSince(iso: string | null, now: number): number {
  if (!iso) return 0
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return 0
  return Math.max(0, Math.floor((now - then) / DAY_MS))
}
