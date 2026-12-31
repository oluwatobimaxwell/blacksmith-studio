import { ScanEye } from 'lucide-react'
import { ChatStep, Text } from '@blacksmith/ui-kit'
import { previewVerdict } from '../../utils/preview-verdict'
import { previewVerdictBadge } from '../../utils/preview-verdict-badge'
import { previewVerdictLine } from '../../utils/preview-verdict-line'
import { SiteAddress } from './site-address'

interface Props {
  answer: string
  isWaiting: boolean
}

/** Whether the work's site answers and lets the studio show it, as a line; opened, what it answered and the headers
 *  that refuse it when it does not. */
export function PreviewCheckCard({ answer, isWaiting }: Props) {
  const verdict = answer ? previewVerdict(answer) : null
  return (
    <ChatStep
      icon={ScanEye}
      title={verdict ? 'Checked the preview' : 'Loading the site'}
      isLive={!verdict && isWaiting}
      standing={verdict && previewVerdictBadge(verdict)}
    >
      {verdict && (
        <>
          <Text fontSize="12.5px" color="ink.muted">
            {previewVerdictLine(verdict)}
          </Text>
          {verdict.kind !== 'none' && <SiteAddress url={verdict.url} />}
          {verdict.kind === 'refused' &&
            verdict.headers.map((header) => (
              <Text key={header} fontFamily="mono" fontSize="11.5px" color="danger" wordBreak="break-all">
                {header}
              </Text>
            ))}
        </>
      )}
    </ChatStep>
  )
}
