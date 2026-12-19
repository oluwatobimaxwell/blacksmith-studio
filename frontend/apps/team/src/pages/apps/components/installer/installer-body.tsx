import type { AppInstaller } from '../../hooks'
import { InstallerChecking } from './installer-checking'
import { InstallerChoose } from './installer-choose'
import { InstallerDone } from './installer-done'
import { InstallerRefused } from './installer-refused'
import { InstallerReview } from './installer-review'

interface Props {
  installer: AppInstaller
}

/** The installer's step. */
export function InstallerBody({ installer }: Props) {
  switch (installer.step) {
    case 'choose':
      return <InstallerChoose onChoose={installer.choose} />
    case 'checking':
      return <InstallerChecking fileName={installer.fileName} />
    case 'refused':
      return <InstallerRefused refusal={installer.refusal} />
    case 'done':
      return <InstallerDone name={installer.review?.name ?? ''} />
    default:
      return <InstallerReview installer={installer} />
  }
}
