import { ScanEye } from 'lucide-react'
import { ChatCard, ChatCardRow, ChatCardStatus, Text } from '@blacksmith/ui-kit'
import { previewVerdict } from '../../utils/preview-verdict'
import { previewVerdictBadge } from '../../utils/preview-verdict-badge'
import { previewVerdictLine } from '../../utils/preview-verdict-line'
import { SiteAddress } from './site-address'
import { StepPending } from './step-pending'

interface Props {
  answer: string
  isWaiting: boolean
}

/** Whether the work's site answers and lets the studio show it, with the headers that refuse it when it does not. */
export function PreviewCheckCard({ answer, isWaiting }: Props) {
  const verdict = answer ? previewVerdict(answer) : null
  return (
    <ChatCard
      icon={ScanEye}
      title="Preview check"
      status={verdict && <ChatCardStatus {...previewVerdictBadge(verdict)} />}
      description={verdict && previewVerdictLine(verdict)}
    >
      {!verdict && isWaiting && (
        <ChatCardRow>
          <StepPending text="Loading the site…" />
        </ChatCardRow>
      )}
      {verdict && verdict.kind !== 'none' && (
        <ChatCardRow>
          <SiteAddress url={verdict.url} />
          {verdict.kind === 'refused' &&
            verdict.headers.map((header) => (
              <Text key={header} fontFamily="mono" fontSize="11.5px" color="danger" wordBreak="break-all" pl="21px">
                {header}
              </Text>
            ))}
        </ChatCardRow>
      )}
    </ChatCard>
  )
}
