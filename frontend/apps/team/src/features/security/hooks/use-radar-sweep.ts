import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '@chakra-ui/react'
import { sectorAt, sweepAngle, type RadarSector } from '../utils'

/** One turn of the sweep, in seconds: brisk while a scan runs, a slow patrol between scans. */
const SCANNING_SECONDS = 4
const WATCHING_SECONDS = 12

/** How often the slice under the sweep is read off the clock. */
const READ_MS = 200

/**
 * The radar's sweep: how long a turn takes, whether it moves at all (it stays still for anyone who asks for less
 * motion), and, while a scan runs, the slice it is over now, read off the same wall clock the sweep turns by.
 */
export function useRadarSweep(sectors: readonly RadarSector[], isScanning: boolean) {
  const isStill = usePrefersReducedMotion()
  const seconds = isScanning ? SCANNING_SECONDS : WATCHING_SECONDS
  const [reading, setReading] = useState<string | null>(null)
  useEffect(() => {
    if (isStill || !isScanning || sectors.length === 0) {
      setReading(null)
      return undefined
    }
    const read = () => setReading(sectorAt(sectors, sweepAngle(Date.now(), seconds)))
    read()
    const timer = window.setInterval(read, READ_MS)
    return () => window.clearInterval(timer)
  }, [isStill, isScanning, sectors, seconds])
  return { seconds, isMoving: !isStill, reading }
}
