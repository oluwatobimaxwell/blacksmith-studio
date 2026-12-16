import { SEVERITY_LOOK, type ThreatRef } from '@/features/security/utils'

const HEADER = 'Fix these threats:'
const THREAT_LINE = /^- (\w+): (.+) in (.+?) \(findings ([^)]+)\)$/

const threatLine = (threat: ThreatRef): string =>
  `- ${threat.severity}: ${threat.title} in ${threat.where} (findings ${threat.findingIds.join(', ')})`

/**
 * A message handing threats to the security teammate: the `/fix-threats` skill, which fixes the ones named, checks
 * nothing broke and opens a pull request, then each threat with the ids of its findings, then what the developer
 * wrote. A message that already starts with a command keeps it, and the threats follow.
 */
export function threatsMessage(threats: readonly ThreatRef[], text: string): string {
  const said = text.trim()
  if (!threats.length) return said
  const block = [HEADER, ...threats.map(threatLine)].join('\n')
  return said.startsWith('/') ? `${said}\n\n${block}` : ['/fix-threats', block, said].filter(Boolean).join('\n\n')
}

function readThreat(line: string): ThreatRef | null {
  const match = THREAT_LINE.exec(line)
  if (!match) return null
  const [, severity = '', title = '', where = '', ids = ''] = match
  const findingIds = ids
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
  const look = Object.values(SEVERITY_LOOK).find((each) => each.label === severity)
  return { key: findingIds[0] ?? title, title, severity, color: look?.color ?? 'ink.faint', where, findingIds }
}

/** The threats a message handed over, as `threatsMessage` wrote them, each keyed by its first finding; and the words
 *  around them. A message that hands over none comes back as it was. */
export function threatsInMessage(text: string): { threats: ThreatRef[]; text: string } {
  const lines = text.split('\n')
  const start = lines.indexOf(HEADER)
  if (start === -1) return { threats: [], text }
  const threats: ThreatRef[] = []
  let end = start + 1
  for (let threat = readThreat(lines[end] ?? ''); threat; threat = readThreat(lines[end] ?? '')) {
    threats.push(threat)
    end += 1
  }
  if (!threats.length) return { threats: [], text }
  const rest = [...lines.slice(0, start), ...lines.slice(end)]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return { threats, text: rest }
}
