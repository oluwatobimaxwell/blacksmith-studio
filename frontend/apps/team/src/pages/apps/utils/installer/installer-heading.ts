import type { AppBundleReview } from '@blacksmith/api'
import type { InstallerStep } from './installer-step'

/** The installer's title and the line under it, for where it has got to. */
export interface InstallerHeading {
  title: string
  description: string
}

/** What the installer's header says at each step: choosing and checking a bundle, then what it is reviewing. */
export function installerHeading(
  step: InstallerStep,
  review: AppBundleReview | null,
  fileName: string,
): InstallerHeading {
  if (step === 'checking') return { title: 'Add an app', description: `Checking ${fileName}` }
  if (step === 'refused') return { title: 'Add an app', description: `${fileName} can't be added yet.` }
  if (!review)
    return { title: 'Add an app', description: "Choose the app's .zip bundle. Nothing is added until you review it." }
  const { name, version, author, installed } = review
  if (step === 'done') return { title: installed ? `${name} is updated` : `${name} is added`, description: '' }
  const by = author ? `, by ${author}` : ''
  return installed
    ? { title: `Update ${name}`, description: `${installed.version} to ${version}${by}` }
    : { title: `Add ${name}`, description: `Version ${version}${by}` }
}
