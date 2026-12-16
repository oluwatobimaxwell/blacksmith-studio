import type { SecurityFinding } from '../utils'

/** A finding as the page reads it, a high one in brace-expansion 1.1.16 unless told otherwise. */
export const finding = (fields: Partial<SecurityFinding>): SecurityFinding => ({
  id: Math.random().toString(),
  kind: 'dependency',
  severity: 'high',
  title: 't',
  description: '',
  path: 'package-lock.json',
  line: null,
  package: 'brace-expansion',
  version: '1.1.16',
  fixedIn: [],
  rule: 'GHSA',
  aliases: [],
  fixedAt: null,
  environment: '',
  service: '',
  fix: '',
  docs: '',
  ticket: null,
  mutedNote: '',
  ...fields,
})
