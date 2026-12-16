import type { Shot } from '@/data/media/shots'
import type { Video } from '@/data/media/videos'

/** Whether a feature's picture is a still or a recording. */
export enum MediaKind {
  Screenshot = 'screenshot',
  Video = 'video',
}

/** What a feature's picture shows: captured from the app, or what it will be until it is. */
export interface FeatureMedia {
  kind: MediaKind
  /** What the capture shows: said on its placeholder until it is taken, and its alt text after. */
  shows: string
  /** The screenshot taken of it, when there is one. */
  shot?: Shot
  /** The recording made of it, when there is one. */
  video?: Video
}

export const MEDIA_KIND_LABEL: Record<MediaKind, string> = {
  [MediaKind.Screenshot]: 'Screenshot to come',
  [MediaKind.Video]: 'Video to come',
}
