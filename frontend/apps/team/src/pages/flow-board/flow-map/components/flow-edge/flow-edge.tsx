import { memo } from 'react'
import { BaseEdge, getSmoothStepPath, type EdgeProps } from '@xyflow/react'
import { usePrefersReducedMotion } from '@chakra-ui/react'
import { useRouteMoves } from '@/stores'
import { edgeStroke, MOVES_DRAWN, type FlowMapEdge } from '../../utils'
import { MovingTicket } from './moving-ticket'

/** A route between two stages, its dashes running while a move's actions do, and the tickets moving down it drawn
 *  travelling along it, a few at most. Still for someone who asks for less motion. */
export const FlowEdge = memo(function FlowEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  animated,
}: EdgeProps<FlowMapEdge>) {
  const moves = useRouteMoves(id)
  const isStill = usePrefersReducedMotion()
  const [path] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 16,
    offset: 32,
  })
  return (
    <>
      <BaseEdge id={id} path={path} markerEnd={markerEnd} style={edgeStroke(!!animated || moves.length > 0)} />
      {!isStill && moves.slice(0, MOVES_DRAWN).map((move) => <MovingTicket key={move.key} path={path} />)}
    </>
  )
})
