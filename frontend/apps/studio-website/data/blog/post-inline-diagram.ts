import type { PostDiagram } from './post'

/** An animated diagram set into a post, where its Markdown says `<!-- diagram:<id> -->`. */
export interface PostInlineDiagram {
  id: PostDiagram
  /** Under it: what to notice. */
  caption: string
}
