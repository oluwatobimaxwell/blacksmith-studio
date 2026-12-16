'use client'

import { useEffect, useRef, useState } from 'react'
import { nextPlaybackRate } from '@/lib/playback-rate'
import { pauseOtherAudio } from '@/lib/pause-other-audio'

interface Options {
  /** Called when the recording plays to its end. */
  onEnded?: () => void
}

/** One recording's state: playing or not, waiting for data, where it is, how long it runs and how fast, with play,
 *  pause, seek, skip and speed. Spread `audioProps` on its `<audio>`; change its `src` and it starts again from the top,
 *  at the same speed. */
export function useAudioPlayer({ onEnded }: Options = {}) {
  const ref = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isWaiting, setIsWaiting] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [rate, setRate] = useState(1)

  // Its length may have loaded before the page came alive, when no handler was listening yet.
  useEffect(() => {
    const audio = ref.current
    if (audio && audio.readyState >= 1) setDuration(audio.duration)
  }, [])

  function play() {
    const audio = ref.current
    if (!audio) return
    pauseOtherAudio(audio)
    void audio.play()
  }

  function toggle() {
    if (ref.current && !ref.current.paused) return ref.current.pause()
    play()
  }

  function seek(seconds: number) {
    const to = Math.min(Math.max(seconds, 0), duration || seconds)
    if (ref.current) ref.current.currentTime = to
    setCurrent(to)
  }

  function skip(seconds: number) {
    seek(current + seconds)
  }

  function changeRate() {
    const next = nextPlaybackRate(rate)
    if (ref.current) {
      ref.current.defaultPlaybackRate = next
      ref.current.playbackRate = next
    }
    setRate(next)
  }

  const audioProps = {
    ref,
    preload: 'metadata' as const,
    onPlay: () => setIsPlaying(true),
    onPause: () => setIsPlaying(false),
    onWaiting: () => setIsWaiting(true),
    onPlaying: () => setIsWaiting(false),
    onCanPlay: () => setIsWaiting(false),
    onEnded: () => {
      setIsPlaying(false)
      onEnded?.()
    },
    onLoadStart: () => {
      setCurrent(0)
      setDuration(0)
    },
    onTimeUpdate: () => setCurrent(ref.current?.currentTime ?? 0),
    onLoadedMetadata: () => setDuration(ref.current?.duration ?? 0),
  }

  return { isPlaying, isWaiting, current, duration, rate, play, toggle, seek, skip, changeRate, audioProps }
}

/** What a player's controls read and call. */
export type AudioPlayer = ReturnType<typeof useAudioPlayer>
