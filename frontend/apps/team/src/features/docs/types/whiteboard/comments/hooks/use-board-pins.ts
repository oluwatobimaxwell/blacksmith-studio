import { useEffect, useRef, useState } from 'react'
import type { ArtifactThread } from '@blacksmith/api'
import type { BoardHandle } from '@blacksmith/whiteboard'
import type { PinSpot } from '../../../../comments'
import { boardPins, pinsSignature } from '../utils/board-pins'

/** The open threads' pins where they sit in the board view, followed once a frame while the board changes and set
 *  only when one moves, so drawing re-renders nothing here. With no threads, the board is not followed at all. */
export function useBoardPins(board: BoardHandle | null, threads: readonly ArtifactThread[]): PinSpot[] {
  const [pins, setPins] = useState<PinSpot[]>([])
  const shown = useRef('')
  useEffect(() => {
    if (!board || !threads.length) {
      shown.current = ''
      setPins([])
      return
    }
    let frame = 0
    const read = () => {
      frame = 0
      const next = boardPins(threads, board)
      const signature = pinsSignature(next)
      if (signature === shown.current) return
      shown.current = signature
      setPins(next)
    }
    read()
    const stop = board.subscribe(() => {
      if (!frame) frame = requestAnimationFrame(read)
    })
    return () => {
      stop()
      if (frame) cancelAnimationFrame(frame)
    }
  }, [board, threads])
  return pins
}
