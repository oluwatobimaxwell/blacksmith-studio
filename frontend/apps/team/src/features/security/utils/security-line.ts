import type { SecurityOverview } from '@blacksmith/api'
import type { PostureGrade } from './posture-grade'
import { scanStatus } from './scan-status'

/** The project's standing after its grade, as one grey line: why the grade and when it was last scanned, "3 high
 *  issues open · Scanned 20 days ago". What the scan read is in `scanSource`. */
export function securityLine(overview: SecurityOverview, grade: PostureGrade): string {
  return [grade.reason, scanStatus(overview).label].filter(Boolean).join(' · ')
}
