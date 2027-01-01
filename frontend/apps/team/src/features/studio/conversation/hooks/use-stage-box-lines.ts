import { useMemo } from 'react'
import type { StageBoxLines } from '../components/stage-box-context'
import type { StageAtWork } from '../utils/stage-at-work'

/** The lines the stage box stands for, kept the same while they are, so the chat's lines redraw only as the box moves. */
export function useStageBoxLines(stage: StageAtWork | null): StageBoxLines | null {
  const itemId = stage?.item.id ?? ''
  const moveId = stage?.moveId ?? ''
  return useMemo(() => (itemId ? { itemId, moveId } : null), [itemId, moveId])
}
