import type { SecurityScan } from '@blacksmith/api'
import { LEDGER_FINDINGS, LEDGER_SECURITY } from '../ledger/security'
import { play } from './play'
import { pushSecurity } from './server-events'
import type { Scene, SecurityState } from './scene'

/** What this push's scan finds that the last one did not: the key in a test, and the raw SQL. */
const NEW_FINDINGS = new Set(['f-stripe-key', 'f-raw-sql'])
/** How long the scan runs before it ends. */
const SCAN_MS = 9_000

/** The Security center while this morning's push is scanned: the sweep brisk over the findings already known, then the
 *  scan ends and the two it found appear in their slices. */
export function securityScanScene(): Scene {
  const latest = LEDGER_SECURITY.latest_scan!
  const running: SecurityScan = { ...latest, id: 'scan-42', status: 'running', ended_at: null }
  const known = LEDGER_FINDINGS.filter((finding) => !NEW_FINDINGS.has(finding.id))
  const security: SecurityState = {
    overview: {
      ...LEDGER_SECURITY,
      scan_under_way: running,
      open_by_severity: { critical: 0, high: 2, medium: 2, low: 1 },
    },
    open: known,
  }
  return {
    security,
    start: () =>
      play([
        [
          SCAN_MS,
          () => {
            const done = {
              ...latest,
              id: running.id,
              created_at: new Date().toISOString(),
              ended_at: new Date().toISOString(),
            }
            security.overview = { ...LEDGER_SECURITY, latest_scan: done }
            security.open = LEDGER_FINDINGS
            pushSecurity({ scan_id: running.id, status: 'done' })
          },
        ],
      ]),
  }
}
