import pluralize from 'pluralize'
import type { MemberWorkRow } from '@blacksmith/api'
import { readMember, type MemberReading } from '@blacksmith/common'

export interface MemberWorkReading {
  state: MemberReading['state']
  /** Under their name: the task they are on now, else where they stand. */
  line: string
  /** A line that reads wrong, such as gone quiet or an invite waiting. */
  isWarning: boolean
  /** Someone invited or not yet started has no week to show. */
  showsWeek: boolean
  /** Their week, said in full. */
  doneLabel: string
  mergedLabel: string
}

/** How a member reads on the list, in the words a manager would use. */
export function readMemberWork(member: MemberWorkRow): MemberWorkReading {
  const reading = readMember(member)
  const task = member.current_task
  return {
    state: reading.state,
    line: task ? `On ${task.code ? `${task.code} · ` : ''}${task.title}` : reading.summary,
    isWarning: !task && reading.state !== 'working',
    showsWeek: reading.state === 'working' || reading.state === 'quiet',
    doneLabel: `${pluralize('task', member.tasks_done, true)} done this week`,
    mergedLabel: `${pluralize('pull request', member.prs_merged, true)} merged this week`,
  }
}
