import { useMemo } from 'react'
import { ElementDefs } from '../canvas/element-defs'
import { ElementItem } from '../canvas/element-item'
import { BoardFilesContext } from '../files/board-files-context'
import type { BoardDocument } from '../model/board-document'
import { PICTURE_ID, pictureFrame } from './picture-frame'
import { BoardStoreContext } from '../store/board-store-context'
import { createBoardStore } from '../store/create-board-store'

interface Props {
  board: BoardDocument
  /** The longest side of the picture, in pixels, so a big board stays one a reader can take in. */
  maxSide: number
  /** Links to the board's pictures, by their upload. */
  links?: Readonly<Record<string, string>>
}

/** A still picture of a whole board on white, every element drawn by its own view, nothing to select or edit. */
export function BoardPicture({ board, maxSide, links = {} }: Props) {
  const store = useMemo(() => createBoardStore(board), [board])
  const frame = pictureFrame(board, maxSide)
  const files = useMemo(() => ({ links }), [links])
  return (
    <BoardStoreContext.Provider value={store}>
      <BoardFilesContext.Provider value={files}>
        <svg
          id={PICTURE_ID}
          width={frame.width}
          height={frame.height}
          viewBox={`${frame.box.x} ${frame.box.y} ${frame.box.w} ${frame.box.h}`}
          style={{ display: 'block', background: '#ffffff' }}
        >
          <ElementDefs />
          {board.order.map((id) => (
            <ElementItem key={id} id={id} />
          ))}
        </svg>
      </BoardFilesContext.Provider>
    </BoardStoreContext.Provider>
  )
}
