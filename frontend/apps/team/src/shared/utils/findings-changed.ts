/** A message on the project's security topic: a scan that moved on, or findings muted, opened again or ticketed. */
export interface SecurityEvent {
  scan_id?: string
  status?: string
  findings_changed?: boolean
}

/** The message says the findings may have changed: a scan ended, or someone, person or teammate, changed them. */
export function findingsChanged({ status, findings_changed }: SecurityEvent): boolean {
  return Boolean(findings_changed) || status === 'done' || status === 'failed'
}
