import { Server } from 'lucide-react'
import { ChatStep, Text } from '@blacksmith/ui-kit'
import { serverHealthBadge } from '../../utils/server-health-badge'
import { serverReadings } from '../../utils/server-readings'
import { ServerReadingRow } from './server-reading-row'

interface Props {
  answer: string
  isWaiting: boolean
}

/** How the project's servers stood when the teammate read them, as a line; opened, each one's state, usage and
 *  problems. */
export function ServerHealthCard({ answer, isWaiting }: Props) {
  const readings = serverReadings(answer)
  const badge = answer ? serverHealthBadge(readings) : null
  return (
    <ChatStep
      icon={Server}
      title={answer ? 'Read the servers' : 'Reading the servers'}
      isLive={!answer && isWaiting}
      standing={badge}
    >
      {answer && readings.length === 0 && (
        <Text fontSize="12.5px" color="ink.muted">
          {answer}
        </Text>
      )}
      {readings.map((reading) => (
        <ServerReadingRow key={reading.name} reading={reading} />
      ))}
    </ChatStep>
  )
}
