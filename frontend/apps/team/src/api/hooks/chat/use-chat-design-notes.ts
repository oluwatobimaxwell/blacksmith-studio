import { useApiMutation, type DesignNoteInputRequest, type DesignNoteStateEnum } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatDesignEndpoints } from './chat-design-endpoints'

/** A note on what the reviewer saw, on the page and at the width it was seen. */
export function useWriteDesignNote(target: ChatTarget) {
  const api = chatDesignEndpoints(target)
  return useApiMutation({
    mutationFn: (body: DesignNoteInputRequest) => api.write(body),
    invalidateKeys: [[...api.reviewKey]],
  })
}

/** Reopen a note, or resolve it. */
export function useMoveDesignNote(target: ChatTarget) {
  const api = chatDesignEndpoints(target)
  return useApiMutation({
    mutationFn: ({ noteId, state }: { noteId: string; state: DesignNoteStateEnum }) => api.move(noteId, { state }),
    invalidateKeys: [[...api.reviewKey]],
  })
}

interface Redraw {
  noteId: string
  pictureUploadId: string
  drawing: object
}

/** A note's screenshot drawn on again: the new picture, already uploaded, and its layers. */
export function useRedrawDesignNote(target: ChatTarget) {
  const api = chatDesignEndpoints(target)
  return useApiMutation({
    mutationFn: ({ noteId, pictureUploadId, drawing }: Redraw) =>
      api.redraw(noteId, { picture_upload_id: pictureUploadId, drawing }),
    invalidateKeys: [[...api.reviewKey]],
  })
}
