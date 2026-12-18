import type { AppBundleReview } from '@blacksmith/api'
import type { InstallerStep } from './installer-step'

/** The bundle an admin picked, as far as it has got before it is added. */
export interface PickedBundle {
  fileName: string
  uploadId: string
  review: AppBundleReview | null
  refusal: string
}

export const NO_BUNDLE: PickedBundle = { fileName: '', uploadId: '', review: null, refusal: '' }

/** The step a picked bundle is on: being checked once named, reviewed once read, refused once said no to. */
export function pickedStep(picked: PickedBundle): InstallerStep {
  if (picked.refusal) return 'refused'
  if (picked.review) return 'review'
  return picked.fileName ? 'checking' : 'choose'
}
