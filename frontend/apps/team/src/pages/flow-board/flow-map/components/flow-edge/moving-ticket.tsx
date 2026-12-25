import { MOVE_SHOWN_MS } from '../../utils'

/** A ticket travelling down its edge once, from the stage it left to the one it entered. */
export function MovingTicket({ path }: { path: string }) {
  return (
    <circle r={5} fill="var(--chakra-colors-accent)" stroke="var(--chakra-colors-surface-canvas)" strokeWidth={2}>
      <animateMotion dur={`${MOVE_SHOWN_MS}ms`} repeatCount={1} fill="freeze" path={path} />
    </circle>
  )
}
