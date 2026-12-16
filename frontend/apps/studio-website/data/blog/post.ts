import { Wallpaper } from '@/lib/backdrops'
import type { PostFigure } from './post-figure'
import type { PostInlineDiagram } from './post-inline-diagram'
import { Term } from './term'

/** The mark on a post's cover. Plain text, so a post crosses from the server page to the browser intact. */
export enum PostMark {
  Key = 'key',
  People = 'people',
  Server = 'server',
  Logo = 'logo',
  Box = 'box',
}

/** The animated diagram of what a post explains, shown after its opening. */
export enum PostDiagram {
  Keys = 'keys',
  TicketRoutes = 'ticket-routes',
  SelfHost = 'self-host',
  SystemMap = 'system-map',
  BoxLifecycle = 'box-lifecycle',
  ColdStart = 'cold-start',
  Bursts = 'bursts',
  BoxVolume = 'box-volume',
  ArchiveStream = 'archive-stream',
  BaseStart = 'base-start',
  Toolchains = 'toolchains',
}

/** What a post is about, shown over its title. */
export enum PostCategory {
  Engineering = 'Engineering',
  Product = 'Product',
  Guides = 'Guides',
}

/** A post's details. Its folder, `data/blog/posts/<slug>/`, holds these details, its Markdown body and its audio scripts. */
export interface Post {
  slug: string
  title: string
  /** A line or two, for the list and for link previews. */
  summary: string
  category: PostCategory
  /** ISO date it was published. */
  date: string
  /** Kept at its address for the links to it, but out of the lists, the sitemap and search: what it explains has gone. */
  isUnlisted?: boolean
  /** The cover's colour and mark, so every post has art without an image to keep. */
  wallpaper: Wallpaper
  mark: PostMark
  diagram: PostDiagram
  /** Under the diagram: the industry's name for the pattern it shows, and what the pattern is. */
  pattern: string
  /** The ideas it leans on, offered at its foot to read about properly. */
  terms: Term[]
  /** Pictures of the studio, each set in where its Markdown marks it. */
  figures: PostFigure[]
  /** Diagrams set into the body, each where its Markdown marks it. */
  diagrams?: PostInlineDiagram[]
}

/** A post with what its pages show besides its details: how long it takes to read, and whether it can be heard. */
export interface PostSummary extends Post {
  minutes: number
  /** False until its read-aloud is recorded, so no player shows without a recording. */
  hasAudio: boolean
}
