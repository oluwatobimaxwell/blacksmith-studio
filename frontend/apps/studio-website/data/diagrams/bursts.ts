/** A ticket's day: when its agent works, as fractions of the day, and what each stretch of work was. */
export const BURSTS = [
  { from: 0.1, to: 0.25, label: 'Builds the ticket' },
  { from: 0.44, to: 0.54, label: 'A review comment' },
  { from: 0.76, to: 0.92, label: 'Next morning' },
]

/** How long downloading everything again takes, drawn before each stretch of work, as a fraction of the day. */
export const COLD_START_SHARE = 0.08

/** The three ways to run a box through that day, top to bottom. */
export const BURST_LANES = ['Keep it running', 'Throw it away', 'Suspend it'] as const

export const BURST_LEGEND = [
  { label: 'Working', key: 'work' },
  { label: 'Downloading everything again', key: 'cold' },
  { label: 'Holding CPU and memory, idle', key: 'idle' },
] as const
