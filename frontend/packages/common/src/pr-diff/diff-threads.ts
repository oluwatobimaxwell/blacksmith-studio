import type { ReactNode } from 'react'

export type DiffSide = 'old' | 'new'

/** Threads of the reader's own, drawn under their lines: which lines on each side have one, and what draws it. */
export interface DiffThreads {
  lines: { old: readonly number[]; new: readonly number[] }
  render: (side: DiffSide, line: number) => ReactNode
}
