'use client'

import { BASE_START_BARS } from '@/data/diagrams/time-bars'
import { TimeBarsDiagram } from './time-bars-diagram'

/** How long a new ticket box takes to be ready, installing everything or starting from the project base. */
export function BaseStartDiagram() {
  return (
    <TimeBarsDiagram
      label="On a Django and React project, a new box that installs everything takes about nine and a half minutes to be ready. A new box restored from the project base is ready in 69 seconds."
      heading="UNTIL A NEW BOX IS READY TO WORK"
      bars={BASE_START_BARS}
    />
  )
}
