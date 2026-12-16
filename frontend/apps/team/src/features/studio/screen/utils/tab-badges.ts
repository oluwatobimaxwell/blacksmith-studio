import type { RailBadge } from '@/shared/components/studio-frame'
import type { StudioPage } from './studio-pages'

interface Args {
  changedFiles: number
  tests: { failed: number; left: number }
}

/** The number each page wears on its tab: files changed on Changes; failing test cases on Test cases, or the ones
 *  still to check when none fail. */
export function tabBadges({ changedFiles, tests }: Args): Partial<Record<StudioPage, RailBadge>> {
  return {
    changes: changedFiles > 0 ? { count: changedFiles } : undefined,
    tests: tests.failed > 0 ? { count: tests.failed } : tests.left > 0 ? { count: tests.left } : undefined,
  }
}
