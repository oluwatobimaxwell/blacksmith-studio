import { DeleteAccountSection } from '@blacksmith/common/delete-account'
import { Page } from '@blacksmith/ui-kit'
import { STUDIO_DELETION_CONSEQUENCES, STUDIO_DELETION_SUMMARY } from './utils/studio-deletion-copy'

const TITLE = 'Danger zone'
const DESCRIPTION = 'Deleting your account waits 14 days, so you can still change your mind.'

export default function DangerSection() {
  return (
    <Page title={TITLE} description={DESCRIPTION}>
      <DeleteAccountSection summary={STUDIO_DELETION_SUMMARY} consequences={STUDIO_DELETION_CONSEQUENCES} />
    </Page>
  )
}
