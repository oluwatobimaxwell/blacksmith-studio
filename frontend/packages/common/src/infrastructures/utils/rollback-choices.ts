import type { SelectFieldOption } from '@blacksmith/ui-kit'

/** What a deploy does when an update fails across servers; the default pauses. */
export const ROLLBACK_CHOICES: SelectFieldOption[] = [
  { value: '', label: 'Default (pause)' },
  { value: 'yes', label: 'Roll back' },
  { value: 'no', label: 'Pause' },
]
