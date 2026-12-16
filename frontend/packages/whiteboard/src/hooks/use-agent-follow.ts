import { useEffect } from 'react'
import { glideView } from '../canvas/glide-view'
import { fittedView } from '../canvas/viewport'
import { useBoard, useBoardApi } from '../store/board-store-context'

/** While the view follows the agent, it glides to show the whole area the agent claimed, once it is known and each
 *  time it changes; at once when the person asks for less motion. */
export function useAgentFollow(width: number, height: number) {
  const store = useBoardApi()
  const claim = useBoard((state) => (state.following ? state.agent?.claim : null))
  useEffect(() => {
    if (!claim || !width || !height) return
    return glideView(store, fittedView(claim, width, height))
  }, [claim, width, height, store])
}
