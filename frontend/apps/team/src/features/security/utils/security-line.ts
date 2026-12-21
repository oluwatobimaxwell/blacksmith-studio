import type { SecurityOverview } from '@blacksmith/api'
import type { PostureGrade } from './posture-grade'
import { scanStatus } from './scan-status'

/** The project's standing after its grade, as one grey line: why the grade, when it was last scanned, and the
 *  repository and commit read: "3 high issues open · Scanned 20 days ago · acme/app at e07d5a1". */
export function securityLine(overview: SecurityOverview, grade: PostureGrade): string {
  const commit = overview.latest_scan?.commit_sha
  return [
    grade.reason,
    scanStatus(overview).label,
    overview.repository && [overview.repository, commit && `at ${commit.slice(0, 7)}`].filter(Boolean).join(' '),
  ]
    .filter(Boolean)
    .join(' · ')
}
