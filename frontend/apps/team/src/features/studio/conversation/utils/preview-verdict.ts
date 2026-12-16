/** What `check_preview` found: no site to show, a site that did not answer, one the studio can show, or one that
 *  refuses to be shown in a frame, with the headers that refuse it. */
export type PreviewVerdict =
  | { kind: 'none'; text: string }
  | { kind: 'down'; url: string; reason: string }
  | { kind: 'shown'; url: string; status: string }
  | { kind: 'refused'; url: string; status: string; headers: string[] }

const DOWN = /^(\S+) did not answer: (.*?)\.?$/
const ANSWERED = /^(\S+) answered (\d+)\./
const REFUSING = 'The headers that refuse it: '

export function previewVerdict(answer: string): PreviewVerdict {
  const text = answer.trim()
  const down = DOWN.exec(text)
  if (down) return { kind: 'down', url: down[1]!, reason: down[2]! }
  const answered = ANSWERED.exec(text)
  if (!answered) return { kind: 'none', text }
  const [, url, status] = answered as unknown as [string, string, string]
  const at = text.indexOf(REFUSING)
  if (at < 0) return { kind: 'shown', url, status }
  const headers = text
    .slice(at + REFUSING.length)
    .replace(/\.$/, '')
    .split('; ')
    .filter(Boolean)
  return { kind: 'refused', url, status, headers }
}
