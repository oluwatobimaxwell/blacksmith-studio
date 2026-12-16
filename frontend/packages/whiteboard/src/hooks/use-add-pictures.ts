import type { Point } from '../model/geometry'
import { nextId } from '../model/next-id'
import { useBoardFiles } from '../files/board-files-context'
import { isPicture } from '../pictures/is-picture'
import { measuredPicture } from '../pictures/measured-picture'
import { pictureSize } from '../pictures/picture-size'
import { useBoardApi } from '../store/board-store-context'
import type { ImageElement } from '../elements/image/image-element'

/** Adding pictures to the board: each image file is put in the bucket, then placed centred at a point, one beside the
 *  next, and chosen. Files that are not pictures are passed over. `canAdd` is false where the board has nowhere to put
 *  files. */
export function useAddPictures() {
  const store = useBoardApi()
  const { upload } = useBoardFiles()
  const add = async (files: readonly File[], at: Point) => {
    if (!upload) return
    const pictures = files.filter(isPicture)
    let left = at.x
    const added: string[] = []
    for (const file of pictures) {
      const [{ width, height }, id] = await Promise.all([measuredPicture(file), upload(file)])
      const { w, h } = pictureSize(width, height)
      const state = store.getState()
      const element: ImageElement = {
        id: nextId(Object.keys(state.board.elements)),
        type: 'image',
        x: left - (pictures.length === 1 ? w / 2 : 0),
        y: at.y - h / 2,
        w,
        h,
        upload: id,
      }
      state.add(element)
      added.push(element.id)
      left += w + 24
    }
    if (added.length) store.getState().select(added)
  }
  return { canAdd: !!upload, add }
}
