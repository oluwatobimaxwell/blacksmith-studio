'use client'

import { COLD_START_BARS } from '@/data/diagrams/time-bars'
import { TimeBarsDiagram } from './time-bars-diagram'

/** What a fresh box downloads before it can start real work. */
export function ColdStartDiagram() {
  return (
    <TimeBarsDiagram
      label="Before a fresh box can work, cloning a typical repository took 145 seconds, installing a Django and React app 412 seconds, downloading Java 21 677 seconds, and fetching a Spring app's Gradle cache 629 seconds, measured on a slow link."
      heading="SECONDS BEFORE REAL WORK CAN START"
      bars={COLD_START_BARS}
    />
  )
}
