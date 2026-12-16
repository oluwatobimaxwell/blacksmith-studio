import type { PathGraph } from '@blacksmith/common/path-flow'

/** What the sign-in panel tells: a label, the path it walks, and what that path means. */
export interface PanelStory {
  eyebrow: string
  graph: PathGraph
  headline: string
  body: string
}
