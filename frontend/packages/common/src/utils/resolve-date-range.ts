import { format, parseISO, subDays } from 'date-fns'
import { trailingWindow } from './trailing-window'

export type DateRangePreset = '7d' | '30d' | '90d' | 'this-sprint' | 'all-time' | 'custom'

/** The dates a page can anchor its non-trailing presets to. A missing
 *  anchor makes that preset unavailable rather than wrong. */
export interface DateRangeAnchors {
  /** ISO date the current sprint started. */
  sprintStart?: string | null
  /** ISO date or datetime the record began (a project's creation). */
  allTimeStart?: string | null
}

export const PRESET_LABEL: Record<DateRangePreset, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  'this-sprint': 'This sprint',
  'all-time': 'All time',
  custom: 'Custom range',
}

const TRAILING_DAYS: Partial<Record<DateRangePreset, number>> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
}

export interface ResolveDateRangeInput {
  preset: DateRangePreset
  /** ISO date for "today", passed in so the maths is testable. */
  today: string
  anchors: DateRangeAnchors
  custom: { from: string; to: string }
  /** The backend's ceiling on a span; anchored presets clamp to it. */
  maxRangeDays: number
  /** What an unavailable preset resolves as. */
  fallback: DateRangePreset
}

export interface ResolvedDateRange {
  dateFrom: string
  dateTo: string
  /** The preset actually applied: the requested one, or the fallback
   *  when its anchor was missing. */
  effectivePreset: DateRangePreset
}

export const toIsoDate = (value: string): string => format(parseISO(value), 'yyyy-MM-dd')

export function isPresetAvailable(preset: DateRangePreset, anchors: DateRangeAnchors): boolean {
  if (preset === 'this-sprint') return Boolean(anchors.sprintStart)
  if (preset === 'all-time') return Boolean(anchors.allTimeStart)
  return true
}

/** Inclusive ISO bounds for a preset. Trailing presets end today;
 *  anchored ones start at their anchor, never earlier than the
 *  ceiling allows and never after today. */
export function resolveDateRange(input: ResolveDateRangeInput): ResolvedDateRange {
  const { today, anchors, custom, maxRangeDays, fallback } = input
  const preset = isPresetAvailable(input.preset, anchors) ? input.preset : fallback
  if (preset === 'custom') {
    return { dateFrom: custom.from, dateTo: custom.to, effectivePreset: preset }
  }
  const floor = format(subDays(parseISO(today), maxRangeDays), 'yyyy-MM-dd')
  const clamp = (iso: string): string => (iso < floor ? floor : iso > today ? today : iso)

  if (preset === 'this-sprint') {
    return {
      dateFrom: clamp(toIsoDate(anchors.sprintStart as string)),
      dateTo: today,
      effectivePreset: preset,
    }
  }
  if (preset === 'all-time') {
    return {
      dateFrom: clamp(toIsoDate(anchors.allTimeStart as string)),
      dateTo: today,
      effectivePreset: preset,
    }
  }
  return {
    dateFrom: trailingWindow(TRAILING_DAYS[preset] ?? 30, parseISO(today)).dateFrom,
    dateTo: today,
    effectivePreset: preset,
  }
}
