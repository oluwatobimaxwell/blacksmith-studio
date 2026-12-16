'use client'

import { useEffect, useRef, useState } from 'react'
import { useAudioPlayer } from '@/components/shared'
import type { EpisodeSummary } from '@/data/podcast/episode'

/** The podcast as a playlist: which episode is loaded, picking another (which plays it), and moving on to the next
 *  when one ends. */
export function usePlaylist(episodes: EpisodeSummary[]) {
  const [index, setIndex] = useState(0)
  const shouldPlay = useRef(false)
  const player = useAudioPlayer({ onEnded: () => index < episodes.length - 1 && select(index + 1) })

  // A newly picked episode plays once its address is on the player.
  useEffect(() => {
    if (!shouldPlay.current) return
    shouldPlay.current = false
    player.play()
  }, [index]) // eslint-disable-line react-hooks/exhaustive-deps

  function select(next: number) {
    if (next === index) return player.toggle()
    shouldPlay.current = true
    setIndex(next)
  }

  return { current: episodes[index], index, select, player }
}
