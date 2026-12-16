import { useMemo, useState } from 'react'
import { format, subDays } from 'date-fns'
import {
  PRESET_LABEL,
  isPresetAvailable,
  resolveDateRange,
  type DateRangeAnchors,
  type DateRangePreset,
} from '../utils/resolve-date-range'

const iso = (date: Date): string => format(date, 'yyyy-MM-dd')
const todayIso = (): string => iso(new Date())

export interface DateRangeOption {
  value: DateRangePreset
  label: string
  /** False when the preset's anchor is missing; menus hide it. */
  available: boolean
}

export interface DateRange {
  /** The preset in effect (an unavailable choice reads as its fallback). */
  preset: DateRangePreset
  /** Resolved inclusive ISO bounds fed to the query. */
  dateFrom: string
  dateTo: string
  /** Custom-mode editable bounds + guard rails for the pickers. */
  customFrom: string
  customTo: string
  minDate: string
  maxDate: string
  /** Every preset except custom, in the order the page asked for. */
  options: DateRangeOption[]
  hasCustom: boolean
  setPreset: (preset: DateRangePreset) => void
  setCustomFrom: (date: string | null) => void
  setCustomTo: (date: string | null) => void
}

interface UseDateRangeOptions {
  presets: DateRangePreset[]
  initialPreset?: DateRangePreset
  /** The backend's ceiling on a span, in days. */
  maxRangeDays?: number
  anchors?: DateRangeAnchors
}

/**
 * Date-range state for a filtered page. Trailing presets resolve to a
 * window ending today; anchored ones ("this sprint", "all time") need
 * their anchor and fall back to the first trailing preset without it;
 * "custom" hands control to two date pickers clamped to the ceiling.
 */
export function useDateRange({
  presets,
  initialPreset = '30d',
  maxRangeDays = 366,
  anchors = {},
}: UseDateRangeOptions): DateRange {
  const [preset, setPreset] = useState<DateRangePreset>(initialPreset)
  const [customFrom, setCustomFrom] = useState<string>(iso(subDays(new Date(), 29)))
  const [customTo, setCustomTo] = useState<string>(todayIso())
  const fallback = presets.find((p) => p === '30d') ?? presets[0] ?? '30d'

  const resolved = useMemo(
    () =>
      resolveDateRange({
        preset,
        today: todayIso(),
        anchors,
        custom: { from: customFrom, to: customTo },
        maxRangeDays,
        fallback,
      }),
    [preset, anchors, customFrom, customTo, maxRangeDays, fallback],
  )

  const options = useMemo<DateRangeOption[]>(
    () =>
      presets
        .filter((value) => value !== 'custom')
        .map((value) => ({
          value,
          label: PRESET_LABEL[value],
          available: isPresetAvailable(value, anchors),
        })),
    [presets, anchors],
  )

  return {
    preset: resolved.effectivePreset,
    dateFrom: resolved.dateFrom,
    dateTo: resolved.dateTo,
    customFrom,
    customTo,
    minDate: iso(subDays(new Date(), maxRangeDays)),
    maxDate: todayIso(),
    options,
    hasCustom: presets.includes('custom'),
    setPreset,
    setCustomFrom: (date) => setCustomFrom(date ?? todayIso()),
    setCustomTo: (date) => setCustomTo(date ?? todayIso()),
  }
}
