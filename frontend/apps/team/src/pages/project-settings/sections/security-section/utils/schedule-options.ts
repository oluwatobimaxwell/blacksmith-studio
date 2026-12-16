import { ScheduleEnum } from '@blacksmith/api'

/** The scheduled scan's choices, in the order the dropdown lists them. */
export const SCHEDULE_OPTIONS: { value: ScheduleEnum; label: string }[] = [
  { value: ScheduleEnum.DAILY, label: 'Every night' },
  { value: ScheduleEnum.WEEKLY, label: 'Once a week' },
  { value: ScheduleEnum.OFF, label: 'Never' },
]
