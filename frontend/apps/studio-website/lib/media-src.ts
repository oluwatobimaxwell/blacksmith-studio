import type { ColorMode } from '@chakra-ui/react'
import type { Shot } from '@/data/media/shots'
import type { Video } from '@/data/media/videos'

/** Where the site serves a screenshot in a colour mode: its copy made for the web. */
export function shotSrc(shot: Shot, mode: ColorMode): string {
  return `/shots/${shot}.${mode}.webp`
}

/** Where the site serves a recording in a colour mode. */
export function videoSrc(video: Video, mode: ColorMode): string {
  return `/videos/${video}.${mode}.mp4`
}

/** Where the site serves a recording's first frame in a colour mode, to show until it plays. */
export function videoPosterSrc(video: Video, mode: ColorMode): string {
  return `/videos/${video}.${mode}.webp`
}
