/** A post read aloud. */
export function listenAudioSrc(slug: string): string {
  return `/audio/listen/${slug}.mp3`
}

/** A podcast episode. */
export function episodeAudioSrc(slug: string): string {
  return `/audio/podcast/${slug}.mp3`
}
