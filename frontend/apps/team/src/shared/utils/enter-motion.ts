import { keyframes } from '@emotion/react'

const appear = keyframes`from { opacity: 0; } to { opacity: 1; }`
const pop = keyframes`from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: none; }`
const rise = keyframes`from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; }`

/** How things come in: an artifact's parts, or a chat card settling into its line: fading, fading while rising a little into place, or popping in. A loading state waits a beat
 *  first, so a quick load shows nothing at all. */
export const enterMotion = {
  appear: `${appear} 160ms ease-out`,
  rise: `${rise} 240ms ease-out both`,
  appearLate: `${appear} 200ms ease-out 300ms both`,
  /** Pops into place after a delay, for a part of a small example played in turn. */
  popAt: (delayMs: number) => `${pop} 320ms cubic-bezier(0.2, 0.9, 0.3, 1.2) ${delayMs}ms both`,
}
