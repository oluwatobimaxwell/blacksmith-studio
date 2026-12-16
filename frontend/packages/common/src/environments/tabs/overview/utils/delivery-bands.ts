import type { NoteTone } from '../../../../tone-note'

const HOUR = 3600
const DAY = 24 * HOUR

/**
 * How each delivery figure stands against the bands teams measure themselves by (DORA's), worded as good, worth a
 * look, or trouble: deploying weekly or more is good, monthly worth a look; a change failure rate of 15% or less is
 * good, 30% worth a look; going live within ten minutes is good, an hour worth a look; restoring within an hour is good,
 * a day worth a look, and still down is trouble. None where there is nothing to judge yet.
 */
export const DELIVERY_BANDS = {
  frequency: (perWeek: number, deploys: number): NoteTone | undefined =>
    deploys === 0 ? undefined : perWeek >= 1 ? 'success' : perWeek >= 0.25 ? 'warning' : 'danger',
  failure: (rate: number | null): NoteTone | undefined =>
    rate === null ? undefined : rate <= 15 ? 'success' : rate <= 30 ? 'warning' : 'danger',
  goLive: (seconds: number | null): NoteTone | undefined =>
    seconds === null ? undefined : seconds <= 10 * 60 ? 'success' : seconds <= HOUR ? 'warning' : 'danger',
  restore: (seconds: number | null, isDown: boolean): NoteTone | undefined =>
    isDown
      ? 'danger'
      : seconds === null
        ? undefined
        : seconds <= HOUR
          ? 'success'
          : seconds <= DAY
            ? 'warning'
            : 'danger',
}
