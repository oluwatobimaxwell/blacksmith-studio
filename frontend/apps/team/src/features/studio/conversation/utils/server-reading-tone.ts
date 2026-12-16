import type { LiveDotIntent } from '@blacksmith/ui-kit'
import type { ServerReading } from './server-readings'

/** A server's dot: offline is danger, online with a problem a warning, online and well a success. */
export function serverReadingTone(reading: ServerReading): LiveDotIntent {
  if (reading.state !== 'online') return 'danger'
  return reading.problems.length > 0 ? 'warning' : 'success'
}
