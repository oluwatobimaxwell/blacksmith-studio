import { useState } from 'react'
import { squareIcon, type SquareIcon } from '../utils/square-icon'

/** The icon picked in an app's details and not yet saved: a new one, which must be square; taking the one it has away; or
 *  neither. A picture that cannot be an icon says why instead. */
export function useAppIconPick() {
  const [picked, setPicked] = useState<SquareIcon | null>(null)
  const [isRemoved, setRemoved] = useState(false)
  const [problem, setProblem] = useState('')
  const reset = () => {
    setPicked(null)
    setRemoved(false)
    setProblem('')
  }
  return {
    picked,
    isRemoved,
    problem,
    isChanged: picked !== null || isRemoved,
    pick: async (file: File | undefined) => {
      if (!file) return
      const made = await squareIcon(file)
      if (typeof made === 'string') return setProblem(made)
      reset()
      setPicked(made)
    },
    remove: () => {
      reset()
      setRemoved(true)
    },
    reset,
  }
}

export type AppIconPick = ReturnType<typeof useAppIconPick>
