/** The search param naming the threat open in the Security center's drawer, by its key: set from the list, or from a
 *  threat waiting in the chat's composer. */
export const THREAT_PARAM = 'threat'

/** A threat from the Security center passed on to the chat: one fix and the findings it clears, as the chip shows it
 *  and the message names it. */
export interface ThreatRef {
  key: string
  title: string
  /** How bad the worst of its findings is, as said: `Critical`. */
  severity: string
  /** Its severity's colour token, as the Security center draws it. */
  color: string
  /** The lockfile, the file and line, or the environment and service. */
  where: string
  findingIds: string[]
}
