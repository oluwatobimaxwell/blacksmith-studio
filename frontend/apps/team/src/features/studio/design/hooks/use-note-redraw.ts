import { useState } from 'react'
import type { DesignNote } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { chatOwnerId, useRedrawDesignNote, type ChatTarget } from '@/api/hooks/chat'
import { useDirectUpload } from '@/shared/hooks'
import { drawnPictureFile, localCopy, noteSketch, type Sketch } from '../utils/sketch'
import { useFailureToast } from '@blacksmith/common/hooks'

/** Drawing on a saved note's screenshot again: opened with its layers, and saved as a new picture in the old one's
 *  place. */
export function useNoteRedraw(target: ChatTarget) {
  const toast = useToast()
  const upload = useDirectUpload({ purpose: 'design_review', ownerId: chatOwnerId(target) })
  const redraw = useRedrawDesignNote(target)
  const [open, setOpen] = useState<{ note: DesignNote; src: string } | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const failed = useFailureToast()('Could not save the drawing')

  const close = () => {
    if (open) URL.revokeObjectURL(open.src)
    setOpen(null)
    upload.reset()
  }

  return {
    start: async (note: DesignNote) => {
      try {
        setOpen({ note, src: await localCopy(note.source_url) })
      } catch (error) {
        toast({ intent: 'danger', title: 'Could not open the screenshot', description: (error as Error).message })
      }
    },
    editor: {
      src: open?.src ?? null,
      initial: open ? noteSketch(open.note.drawing) : null,
      isSaving: isSaving || redraw.isPending,
      onCancel: close,
      onDone: (sketch: Sketch) => {
        if (!open) return
        setIsSaving(true)
        const fail = (error: Error) => {
          failed(error)
          setIsSaving(false)
        }
        drawnPictureFile(open.src, sketch).then(
          (file) =>
            upload.send(file, {
              onSuccess: (pictureUploadId) => {
                setIsSaving(false)
                redraw.mutate(
                  { noteId: open.note.id, pictureUploadId, drawing: sketch },
                  { onSuccess: close, onError: failed },
                )
              },
              onError: fail,
            }),
          fail,
        )
      },
    },
  }
}
