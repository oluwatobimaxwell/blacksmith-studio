import { existsSync } from 'node:fs'
import path from 'node:path'
import { listenAudioSrc } from './audio-src'

/** Whether a post has been recorded yet. Server only: it looks for the file at build time. */
export function hasListenAudio(slug: string): boolean {
  return existsSync(path.join(process.cwd(), 'public', listenAudioSrc(slug)))
}
