/** One of the project's servers as the teammate read it: what runs there, how it stands, and what is wrong. */
export interface ServerReading {
  name: string
  /** The environments that deploy there. */
  kinds: string[]
  /** `online`, `offline`, or another state its runner reported. */
  state: string
  runner: string
  /** CPUs, load, disk and containers, in a line. */
  usage: string
  problems: string[]
}

const HEAD = /^(\S.*) \(runs (.*)\): ([^,]+), runner (.+)$/
const PROBLEM = 'problem: '

/** The servers in what `server_health` answered, in its order; none when it named none. */
export function serverReadings(answer: string): ServerReading[] {
  const readings: ServerReading[] = []
  for (const line of answer.split('\n')) {
    const head = HEAD.exec(line)
    if (head) {
      readings.push({
        name: head[1]!,
        kinds: head[2]!.split(', ').filter(Boolean),
        state: head[3]!,
        runner: head[4]!,
        usage: '',
        problems: [],
      })
      continue
    }
    const current = readings[readings.length - 1]
    const text = line.trim()
    if (!current || !text || text === 'no problems seen') continue
    if (text.startsWith(PROBLEM)) current.problems.push(text.slice(PROBLEM.length))
    else current.usage = text
  }
  return readings
}
