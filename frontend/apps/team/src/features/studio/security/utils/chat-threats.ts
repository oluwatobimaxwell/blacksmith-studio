import type { TaskMessage } from '@blacksmith/api'
import type { ThreatRef } from '@/features/security/utils'
import { threatsInMessage } from '../../composer/utils/threats-message'

/** The threats handed to the chat in its messages, the latest first, each once. */
export function chatThreats(messages: readonly TaskMessage[]): ThreatRef[] {
  const handed = new Map<string, ThreatRef>()
  for (const message of [...messages].reverse()) {
    for (const threat of threatsInMessage(message.body).threats)
      if (!handed.has(threat.key)) handed.set(threat.key, threat)
  }
  return [...handed.values()]
}
