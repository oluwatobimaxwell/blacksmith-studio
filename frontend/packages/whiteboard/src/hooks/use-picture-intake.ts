import type { ClipboardEvent, DragEvent } from 'react'
import { middlePoint } from '../canvas/view-moves'
import { toBoard } from '../canvas/viewport'
import { isPicture } from '../pictures/is-picture'
import { useBoardApi } from '../store/board-store-context'
import { useAddPictures } from './use-add-pictures'

/** Pictures coming onto the board: pasted or picked ones land in the middle of the view, dropped ones where they are
 *  dropped. Pasting anything that is not a picture is left alone. */
export function usePictureIntake() {
  const store = useBoardApi()
  const pictures = useAddPictures()
  const middle = () => middlePoint(store.getState().view, store.getState().screen)
  return {
    canAdd: pictures.canAdd,
    pick: (files: readonly File[]) => void pictures.add(files, middle()),
    onPaste: (event: ClipboardEvent) => {
      const files = [...event.clipboardData.files]
      if (store.getState().editing || !files.some(isPicture)) return
      event.preventDefault()
      void pictures.add(files, middle())
    },
    onDragOver: (event: DragEvent) => {
      if (pictures.canAdd && event.dataTransfer.types.includes('Files')) event.preventDefault()
    },
    onDrop: (event: DragEvent) => {
      if (!pictures.canAdd || !event.dataTransfer.files.length) return
      event.preventDefault()
      const rect = event.currentTarget.getBoundingClientRect()
      const at = toBoard(store.getState().view, { x: event.clientX - rect.left, y: event.clientY - rect.top })
      void pictures.add([...event.dataTransfer.files], at)
    },
  }
}
