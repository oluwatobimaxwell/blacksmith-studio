import { useBoard } from '../store/board-store-context'
import { AGENT_ACCENT } from '@blacksmith/ui-kit'

/** The area the agent claimed, outlined with a faint fill, so the board shows at once that it heard. */
export function AgentClaim() {
  const claim = useBoard((state) => state.agent?.claim)
  const zoom = useBoard((state) => state.view.zoom)
  if (!claim) return null
  return (
    <rect
      className="agent-appear"
      x={claim.x}
      y={claim.y}
      width={claim.w}
      height={claim.h}
      rx={16 / zoom}
      fill={AGENT_ACCENT}
      fillOpacity={0.06}
      stroke={AGENT_ACCENT}
      strokeWidth={2 / zoom}
      pointerEvents="none"
    />
  )
}
