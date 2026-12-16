import { useBoard } from '../store/board-store-context'
import { AGENT_ACCENT, ON_AGENT_ACCENT } from '@blacksmith/ui-kit'

/** The agent's cursor and name where it is working, the same size at any zoom, gliding from one write to the next.
 *  Until it first writes, its name says it is working. */
export function AgentCursor() {
  const name = useBoard((state) => state.agent?.name)
  const at = useBoard((state) => state.agentCursor)
  const zoom = useBoard((state) => state.view.zoom)
  const wrote = useBoard((state) => state.agentWriteCount > 0)
  if (!name || !at) return null
  const label = wrote ? name : `${name} is working…`
  const width = 16 + label.length * 7.2
  return (
    <g className="agent-cursor" transform={`translate(${at.x},${at.y}) scale(${1 / zoom})`} pointerEvents="none">
      <path d="M0 0 L5 15 L7.5 8.5 L14 6.5 Z" fill={AGENT_ACCENT} stroke={ON_AGENT_ACCENT} strokeWidth={1.2} />
      <rect x={10} y={16} width={width} height={22} rx={11} fill={AGENT_ACCENT} />
      <text x={18} y={31} fontSize={12} fontWeight={600} fill={ON_AGENT_ACCENT} fontFamily="var(--chakra-fonts-body)">
        {label}
      </text>
    </g>
  )
}
