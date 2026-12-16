import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { imageDefinition } from '../elements/image/image-definition'
import type { ImageElement } from '../elements/image/image-element'
import { registerElements } from '../elements/register-elements'
import { BoardFilesContext } from '../files/board-files-context'
import { useAddPictures } from '../hooks/use-add-pictures'
import { EMPTY_BOARD } from '../model/board-document'
import { pictureSize } from '../pictures/picture-size'
import { BoardStoreContext } from '../store/board-store-context'
import { createBoardStore } from '../store/create-board-store'

vi.mock('../pictures/measured-picture', () => ({ measuredPicture: async () => ({ width: 1200, height: 600 }) }))

registerElements()

const photo = new File(['png'], 'cat.png', { type: 'image/png' })
const notes = new File(['hi'], 'notes.txt', { type: 'text/plain' })

describe('pictures', () => {
  it('should add a picture put in the bucket, centred where it lands, at a size that fits', async () => {
    const store = createBoardStore(EMPTY_BOARD)
    const upload = vi.fn(async () => 'upload-1')
    const wrapper = ({ children }: { children: ReactNode }) => (
      <BoardStoreContext.Provider value={store}>
        <BoardFilesContext.Provider value={{ links: {}, upload }}>{children}</BoardFilesContext.Provider>
      </BoardStoreContext.Provider>
    )
    const { result } = renderHook(() => useAddPictures(), { wrapper })
    await result.current.add([photo, notes], { x: 0, y: 0 })
    await waitFor(() => expect(store.getState().board.order).toHaveLength(1))
    const [picture] = Object.values(store.getState().board.elements) as unknown as ImageElement[]
    expect(upload).toHaveBeenCalledTimes(1)
    expect(picture).toMatchObject({ type: 'image', upload: 'upload-1', x: -240, y: -120, w: 480, h: 240 })
    expect(store.getState().selection).toEqual([picture!.id])
  })

  it('should not offer to add pictures where the board has nowhere to keep them', () => {
    const store = createBoardStore(EMPTY_BOARD)
    const wrapper = ({ children }: { children: ReactNode }) => (
      <BoardStoreContext.Provider value={store}>{children}</BoardStoreContext.Provider>
    )
    expect(renderHook(() => useAddPictures(), { wrapper }).result.current.canAdd).toBe(false)
  })

  it('should keep a small picture at its own size', () => {
    expect(pictureSize(200, 100)).toEqual({ w: 200, h: 100 })
  })

  it('should keep its shape when it is resized', () => {
    const picture: ImageElement = { id: 'p', type: 'image', x: 0, y: 0, w: 400, h: 200, upload: 'u' }
    expect(imageDefinition.resize!(picture, { x: 0, y: 0, w: 200, h: 500 })).toMatchObject({ w: 200, h: 100 })
  })
})
