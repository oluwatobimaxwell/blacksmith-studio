import type { Sprint } from '@blacksmith/api'
import { SprintView } from '@/pages/sprint'
import { SprintEmpty } from './sprint-empty'

interface Props {
  sprint: Sprint | null
  /** The project has run or planned a sprint before. */
  hasHadASprint: boolean
}

/** The running sprint itself, as its own page shows it; with none running, the way to plan one. */
export function SprintSection({ sprint, hasHadASprint }: Props) {
  return sprint ? <SprintView sprint={sprint} /> : <SprintEmpty hasHadASprint={hasHadASprint} />
}
