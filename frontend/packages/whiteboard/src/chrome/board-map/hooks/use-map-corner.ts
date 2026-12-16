import { useState } from 'react'
import { centreBoard } from '../../../canvas/centre-board'
import { glideView } from '../../../canvas/glide-view'
import { fullSize } from '../../../canvas/view-moves'
import { useBoard, useBoardApi } from '../../../store/board-store-context'

/** The board's corner: its zoom, going back to full size, centring the board, and showing or hiding its map. */
export function useMapCorner() {
  const store = useBoardApi()
  const zoom = useBoard((state) => Math.round(state.view.zoom * 100))
  const [isMapOpen, setMapOpen] = useState(false)
  return {
    zoom,
    isMapOpen,
    toggleMap: () => setMapOpen((open) => !open),
    centre: () => centreBoard(store),
    toFullSize: () => {
      const { view, screen } = store.getState()
      glideView(store, fullSize(view, screen))
    },
  }
}
