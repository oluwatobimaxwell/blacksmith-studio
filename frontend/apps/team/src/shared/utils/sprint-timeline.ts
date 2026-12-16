/**
 * Sprint-timeline helpers — derive day-of-sprint, total days, and the
 * milestone marker offsets (Kickoff / Design / Mid-sprint / Code
 * freeze / Demo / Retro) from the sprint's start + end dates. No
 * per-sprint milestone model needed for v1; the offsets are fixed
 * fractions of the sprint window.
 */

import { differenceInCalendarDays, format, isSameYear, isValid, parseISO, startOfDay } from 'date-fns'

export interface TimelineMarker {
  /** Stable key + UI label. */
  key: 'kickoff' | 'design' | 'mid' | 'freeze' | 'demo' | 'retro'
  label: string
  /** Position along the track as a percentage. */
  pct: number
}

/** Fixed marker positions across any sprint, matching the design. */
const MARKERS: TimelineMarker[] = [
  { key: 'kickoff', label: 'Kickoff', pct: 2 },
  { key: 'design', label: 'Design', pct: 18 },
  { key: 'mid', label: 'Mid-sprint', pct: 50 },
  { key: 'freeze', label: 'Code freeze', pct: 75 },
  { key: 'demo', label: 'Demo', pct: 90 },
  { key: 'retro', label: 'Retro', pct: 98 },
]

export interface SprintTimeline {
  /** Total inclusive days in the sprint (start + end counted). */
  totalDays: number
  /** 1-based day number within the sprint. Clamped to [1, totalDays]
   *  for active sprints; `null` when the sprint hasn't started. */
  currentDay: number | null
  /** Progress along the track as a percentage [0, 100]. */
  progressPct: number
  markers: TimelineMarker[]
  /** Human label for the current day — "Day 4 · Thursday, Apr 18".
   *  Falls back to a "Starts ..." / "Ended ..." line outside the
   *  window. */
  currentDayLabel: string
}

export function deriveSprintTimeline(startIso: string, endIso: string, now: Date = new Date()): SprintTimeline {
  const start = startOfDay(parseISO(startIso))
  const end = startOfDay(parseISO(endIso))
  const today = startOfDay(now)

  const totalDays = Math.max(1, differenceInCalendarDays(end, start) + 1)

  if (today < start) {
    return {
      totalDays,
      currentDay: null,
      progressPct: 0,
      markers: MARKERS,
      currentDayLabel: `Starts ${formatDay(start)}`,
    }
  }
  if (today > end) {
    return {
      totalDays,
      currentDay: totalDays,
      progressPct: 100,
      markers: MARKERS,
      currentDayLabel: `Ended ${formatDay(end)}`,
    }
  }

  const elapsedDays = differenceInCalendarDays(today, start) + 1
  const currentDay = clamp(elapsedDays, 1, totalDays)
  const progressPct = totalDays === 1 ? 100 : clamp(((currentDay - 1) / (totalDays - 1)) * 100, 0, 100)

  return {
    totalDays,
    currentDay,
    progressPct,
    markers: MARKERS,
    currentDayLabel: `Day ${currentDay} · ${formatDay(today)}`,
  }
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n))
}

function formatDay(d: Date): string {
  return format(d, 'EEEE, MMM d')
}

/** Compact "Jun 1 — Jun 15" range used in board / list eyebrows.
 *  Drops the start year when both dates share it. */
export function formatSprintDateRange(startISO: string, endISO: string): string {
  const start = parseISO(startISO)
  const end = parseISO(endISO)
  if (!isValid(start) || !isValid(end)) return ''
  const sameYear = isSameYear(start, end)
  return `${format(start, sameYear ? 'MMM d' : 'MMM d, yyyy')} — ${format(end, 'MMM d, yyyy')}`
}

/** A sprint's day as its lines name it: "Dec 1". */
export function sprintDayLabel(iso: string): string {
  return format(parseISO(iso), 'MMM d')
}
