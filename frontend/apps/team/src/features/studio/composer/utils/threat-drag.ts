import type { ThreatRef } from '@/features/security/utils'

/** Threats picked up in the Security center to drop on the chat, under a type of their own so only the chat takes
 *  them. They travel whole, as their findings are read again by id once sent. */
const MIME = 'application/x-blacksmith-security-threats'

export function startThreatDrag(dataTransfer: DataTransfer, threats: readonly ThreatRef[]) {
  dataTransfer.setData(MIME, JSON.stringify(threats))
  dataTransfer.effectAllowed = 'copy'
}

/** Whether a drag carries threats, told from its types: what it carries can only be read once it lands. */
export const carriesThreats = (types: readonly string[]) => types.includes(MIME)

export function readThreatDrag(dataTransfer: DataTransfer): ThreatRef[] {
  try {
    const threats = JSON.parse(dataTransfer.getData(MIME) || '[]')
    return Array.isArray(threats) ? threats : []
  } catch {
    return []
  }
}
