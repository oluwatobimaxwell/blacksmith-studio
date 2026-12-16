import { addDays, format, isSameDay, parseISO, startOfDay } from 'date-fns'
import type { Deployment } from '@blacksmith/api'

/** One day of the activity chart: when it was, and how many of its deploys went live, failed, or neither. */
export interface ActivityDay {
  key: string
  label: string
  live: number
  failed: number
  other: number
}

/** The deploys of the last `days` days, a bar a day, oldest first, today last: how many went live, failed, or were
 *  stopped or still running. */
export function deployActivity(deployments: Deployment[], days = 30, now: Date = new Date()): ActivityDay[] {
  const today = startOfDay(now)
  return Array.from({ length: days }, (_, index) => {
    const day = addDays(today, index - days + 1)
    const ofDay = deployments.filter((each) => isSameDay(parseISO(each.created_at), day))
    const live = ofDay.filter((each) => each.state === 'succeeded').length
    const failed = ofDay.filter((each) => each.state === 'failed').length
    return {
      key: format(day, 'yyyy-MM-dd'),
      label: format(day, 'EEE d MMM'),
      live,
      failed,
      other: ofDay.length - live - failed,
    }
  })
}
