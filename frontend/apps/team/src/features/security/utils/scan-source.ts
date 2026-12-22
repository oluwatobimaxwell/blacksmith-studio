import type { SecurityOverview } from '@blacksmith/api'

/** What the last scan read, for a hover on the standing: "acme/app at e07d5a1"; empty before any repository. */
export function scanSource(overview: SecurityOverview): string {
  const commit = overview.latest_scan?.commit_sha
  return [overview.repository, overview.repository && commit && `at ${commit.slice(0, 7)}`].filter(Boolean).join(' ')
}
