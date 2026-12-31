import { Text } from '@blacksmith/ui-kit'
import type { MachineNotice } from '../utils/machine-notice'
import { ComposerNotice } from './composer-notice'

/** Over the composer while the chat's machine is not as it should be: what is wrong, in a line, and what happens
 *  next. Nothing while all is well. */
export function MachineNoticeCard({ notice }: { notice: MachineNotice | null }) {
  if (!notice) return null
  return (
    <ComposerNotice icon={notice.icon} title={notice.title}>
      <Text fontSize="13px" color="ink.muted" lineHeight="1.45">
        {notice.text}
      </Text>
    </ComposerNotice>
  )
}
