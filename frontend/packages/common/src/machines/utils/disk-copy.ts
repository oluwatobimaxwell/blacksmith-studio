import pluralize from 'pluralize'
import type { DiskCleanupResult } from '@blacksmith/api'
import { formatBytes } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '../../utils/format-relative-time'

/** Over the disk: what the runner is doing about it, or when it was last looked at. */
export function diskStatusLine(working: string, surveyedAt: string | undefined): string {
  if (working === 'cleaning') return 'Freeing space…'
  if (working === 'surveying') return 'Looking at the disk…'
  return `Looked ${formatRelativeTime(surveyedAt)}`
}

/** What the last cleanup freed and when, and the volumes it kept because they came into use. */
export function freedLine(result: DiskCleanupResult, cleanedAt: string): string {
  const kept = result.failed.length ? ` Kept ${pluralize('volume', result.failed.length, true)} still in use.` : ''
  return `Freed ${formatBytes(result.freed_bytes) || 'nothing'} ${formatRelativeTime(cleanedAt)}.${kept}`
}
