import { StatusE46Enum, type ArtifactThread } from '@blacksmith/api'
import type { BoardHandle } from '@blacksmith/whiteboard'
import type { PinSpot } from '../../../../comments'
import { threadPoint } from './thread-point'

/** The pins of the open threads the board can place; a thread on an element that is gone shows only in the panel. */
export function boardPins(threads: readonly ArtifactThread[], board: BoardHandle) {
  return threads.flatMap((thread): PinSpot[] => {
    const point = thread.status === StatusE46Enum.OPEN ? threadPoint(thread, board) : null
    if (!point) return []
    const { x, y } = board.toScreen(point)
    return [{ id: thread.id, left: x, top: y }]
  })
}

/** The pins in a few characters, to tell whether any moved. */
export function pinsSignature(pins: readonly PinSpot[]) {
  return pins.map((pin) => `${pin.id}:${Math.round(pin.left)}:${Math.round(pin.top)}`).join('|')
}
