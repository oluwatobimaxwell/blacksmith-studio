import type { MemberWorkRow } from '@blacksmith/api'
import { memberProjectsLine } from './member-projects-line'
import { memberDisciplinesLine } from './member-disciplines-line'

/** A member's second line: what they do, then where, either left out when there is none. */
export function memberWorkLine(member: MemberWorkRow, labels: Record<string, string>): string {
  return [memberDisciplinesLine(member, labels), memberProjectsLine(member)].filter(Boolean).join(' · ')
}
