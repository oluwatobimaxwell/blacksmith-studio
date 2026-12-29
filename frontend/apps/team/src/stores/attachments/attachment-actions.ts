import { attachmentsOf } from './attachments-of'
import { useAttachmentsStore } from './attachments-store'

/** Changing a chat's attachments from anywhere, a handler or a hook alike, without subscribing to them. A change that
 *  leaves a list as it was is let go, so no one redraws and nothing is written down. */
export const attachmentActions = {
  /** A list moved by `change`, which reads it as it is now; emptied, it leaves no entry. */
  update: <T>(id: string, change: (was: readonly T[]) => readonly T[]) => {
    const was = attachmentsOf<T>(useAttachmentsStore.getState(), id)
    const next = change(was)
    if (next === was || (next.length === 0 && was.length === 0)) return
    useAttachmentsStore.setState(({ lists: { [id]: _was, ...others } }) => ({
      lists: next.length ? { ...others, [id]: next } : others,
    }))
  },
  /** Several lists emptied at once, as a message takes them all: one change, one redraw. */
  clear: (ids: readonly string[]) => {
    const { lists } = useAttachmentsStore.getState()
    if (!ids.some((id) => id in lists)) return
    const left = { ...lists }
    ids.forEach((id) => delete left[id])
    useAttachmentsStore.setState({ lists: left })
  },
}
