import { Server } from 'lucide-react'
import { ChatCard, ChatCardRow, ChatCardStatus, Text } from '@blacksmith/ui-kit'
import { serverHealthBadge } from '../../utils/server-health-badge'
import { serverReadings } from '../../utils/server-readings'
import { ServerReadingRow } from './server-reading-row'
import { StepPending } from './step-pending'

interface Props {
  answer: string
  isWaiting: boolean
}

/** How the project's servers stood when the teammate read them: each one's state, usage and problems. */
export function ServerHealthCard({ answer, isWaiting }: Props) {
  const readings = serverReadings(answer)
  const badge = answer ? serverHealthBadge(readings) : null
  return (
    <ChatCard icon={Server} title="Server health" status={badge && <ChatCardStatus {...badge} />}>
      {!answer && isWaiting && (
        <ChatCardRow>
          <StepPending text="Reading the servers…" />
        </ChatCardRow>
      )}
      {answer && readings.length === 0 && (
        <ChatCardRow>
          <Text fontSize="13px" color="ink.muted">
            {answer}
          </Text>
        </ChatCardRow>
      )}
      {readings.map((reading) => (
        <ServerReadingRow key={reading.name} reading={reading} />
      ))}
    </ChatCard>
  )
}
