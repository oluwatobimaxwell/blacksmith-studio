import { type RefObject } from 'react'
import { CANVAS_ESCAPE_MESSAGE } from './constants'
import { useFrameMessage } from './use-frame-message'

interface EscapeMessage {
  type: typeof CANVAS_ESCAPE_MESSAGE
}

/**
 * Runs `onEscape` when the reader presses Escape inside the canvas.
 *
 * Keyboard events belong to the focused document, so the moment a
 * reader clicks into a canvas, the app stops hearing their keys — and
 * the app's own Escape-to-close is the one they are most likely to
 * reach for next. The frame forwards that single key back out (see
 * `CANVAS_ESCAPE_MESSAGE`); this is the other end.
 *
 * Carries no payload, so there is nothing left for this hook to do
 * beyond naming the message: `useFrameMessage` has already established
 * that it came from this frame and nowhere else.
 */
export function useCanvasEscape(frameRef: RefObject<HTMLIFrameElement | null>, onEscape?: () => void): void {
  useFrameMessage<EscapeMessage>(frameRef, CANVAS_ESCAPE_MESSAGE, onEscape)
}
