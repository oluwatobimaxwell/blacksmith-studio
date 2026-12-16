import { useEffect, useState } from 'react'

const LINES = ['is thinking', 'is looking into it', 'is working out a reply']

/** How long each line shows before the next. */
const EVERY_MS = 3500

/** What someone is doing while they work on a reply, changing now and then so a wait does not look stuck. */
export function useThinkingLine(name: string): string {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((at) => (at + 1) % LINES.length), EVERY_MS)
    return () => window.clearInterval(timer)
  }, [])

  return `${name} ${LINES[index]}`
}
