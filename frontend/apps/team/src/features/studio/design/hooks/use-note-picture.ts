import { useState, type ClipboardEvent } from 'react'
import { allOf, succeed, type CallbackTask, type Callbacks } from '@blacksmith/common/utils'
import { useToast } from '@blacksmith/ui-kit'
import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'
import { useDirectUpload } from '@/shared/hooks'
import { drawnPictureFile, type Sketch } from '../utils/sketch'

/** What a note's picture is saved with: the screenshot's upload, the drawing's when there is one, and its layers. */
export interface NotePictureUploads {
  source_upload_id?: string
  picture_upload_id?: string | null
  drawing?: Sketch | null
}

interface Drawn {
  file: File
  url: string
  sketch: Sketch
}

/**
 * The screenshot on the note being written: pasted, dropped, snipped or picked from the page, and drawn on. One
 * pasted, dropped or snipped opens in the editor at once; one of a picked element waits, its element already said.
 * Nothing goes to the bucket until the note is saved, so a note dropped halfway leaves no files behind.
 */
export function useNotePicture(target: ChatTarget) {
  const toast = useToast()
  const upload = useDirectUpload({ purpose: 'design_review', ownerId: chatOwnerId(target) })
  const [source, setSource] = useState<{ file: File; url: string } | null>(null)
  const [drawn, setDrawn] = useState<Drawn | null>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [isFlattening, setIsFlattening] = useState(false)

  const clear = () => {
    if (source) URL.revokeObjectURL(source.url)
    if (drawn) URL.revokeObjectURL(drawn.url)
    setSource(null)
    setDrawn(null)
    setIsDrawing(false)
    upload.reset()
  }

  const attach = (file: File | undefined, { draw = true }: { draw?: boolean } = {}): boolean => {
    if (!file?.type.startsWith('image/')) return false
    clear()
    setSource({ file, url: URL.createObjectURL(file) })
    setIsDrawing(draw)
    return true
  }

  return {
    /** What the composer shows: the drawing when there is one, else the screenshot. */
    preview: drawn?.url ?? source?.url ?? null,
    /** Takes an image file, opened to draw on unless `draw` is false; anything else is left alone. */
    attach,
    /** A screenshot pasted into the note; pasted text is left to the field. */
    onPaste: (event: ClipboardEvent) => {
      if (attach(event.clipboardData.files[0])) event.preventDefault()
    },
    /** A drag carrying files, which may hold a screenshot. */
    acceptsDrop: (types: readonly string[]) => types.includes('Files'),
    /** A screenshot dropped on the note. */
    drop: (dataTransfer: DataTransfer) => {
      attach(dataTransfer.files[0])
    },
    remove: clear,
    /** Opens the screenshot in the editor again. */
    draw: () => setIsDrawing(true),
    editor: {
      src: isDrawing ? (source?.url ?? null) : null,
      initial: drawn?.sketch ?? null,
      isSaving: isFlattening,
      onCancel: () => setIsDrawing(false),
      onDone: async (sketch: Sketch) => {
        if (!source) return
        if (drawn) URL.revokeObjectURL(drawn.url)
        if (!sketch.shapes.length) {
          setDrawn(null)
          setIsDrawing(false)
          return
        }
        setIsFlattening(true)
        try {
          const file = await drawnPictureFile(source.url, sketch)
          setDrawn({ file, url: URL.createObjectURL(file), sketch })
          setIsDrawing(false)
        } catch (error) {
          toast({ intent: 'danger', title: 'Could not keep the drawing', description: (error as Error).message })
        } finally {
          setIsFlattening(false)
        }
      },
    },
    /** Sends the screenshot, and the drawing when there is one, for the note about to be saved. */
    send: (callbacks: Callbacks<NotePictureUploads>) => {
      if (!source) return succeed(callbacks, {})
      const one =
        (file: File): CallbackTask<string> =>
        (each) =>
          upload.send(file, each)
      allOf([one(source.file), ...(drawn ? [one(drawn.file)] : [])], {
        ...callbacks,
        onSuccess: ([sourceId, pictureId]) =>
          callbacks.onSuccess?.({
            source_upload_id: sourceId,
            picture_upload_id: pictureId ?? null,
            drawing: drawn?.sketch ?? null,
          }),
      })
    },
    clear,
  }
}

export type NotePicture = ReturnType<typeof useNotePicture>
