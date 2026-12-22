import type { UploadedAppRow } from './app-rows'

/** The word beside an app's name for how it stands: run from its developer's machine, or suspended; '' for one that
 *  simply runs. */
export function uploadedAppState(outside: Pick<UploadedAppRow['outside'], 'isInDevelopment' | 'isSuspended'>): string {
  if (outside.isSuspended) return 'Suspended'
  if (outside.isInDevelopment) return 'In development'
  return ''
}
