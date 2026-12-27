import type { LiveDotIntent } from '@blacksmith/ui-kit'
import type { QaCaseResultEnum } from '@blacksmith/api'

/** Where a case stands, as the status beside its title reads it. */
export const QA_RESULT_STATUS: Record<QaCaseResultEnum, { label: string; dot: LiveDotIntent | null }> = {
  untested: { label: 'Not tested', dot: null },
  passed: { label: 'Passed', dot: 'success' },
  failed: { label: 'Failed', dot: 'danger' },
}
