/** One bar of a time diagram: what took the time, how long, and how to say it. */
export interface TimeBar {
  label: string
  seconds: number
  shown: string
  /** Drawn in the highlight colour: the one the diagram is about. */
  isHighlight?: boolean
}

/** What a fresh box downloads before it can work, measured on a slow link. */
export const COLD_START_BARS: TimeBar[] = [
  { label: 'Clone a typical repository', seconds: 145, shown: '145 s' },
  { label: 'Install a Django and React app', seconds: 412, shown: '412 s' },
  { label: 'Download Java 21', seconds: 677, shown: '677 s' },
  { label: 'Fetch a Spring app’s Gradle cache', seconds: 629, shown: '629 s' },
]

/** A new ticket box on a Django and React project, installing everything or starting from the project base. */
export const BASE_START_BARS: TimeBar[] = [
  { label: 'A new box, installing everything', seconds: 570, shown: 'about 9.5 min' },
  { label: 'A new box from the project base', seconds: 69, shown: '69 s', isHighlight: true },
]
