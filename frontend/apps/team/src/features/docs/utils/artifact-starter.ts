import type { LucideIcon } from 'lucide-react'

/** One way to start an empty artifact: what the agent is asked to make in it. */
export interface ArtifactStarter {
  icon: LucideIcon
  label: string
  request: string
}
