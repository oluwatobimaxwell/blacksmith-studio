import { changesNothing } from './changes-nothing'
import { EMPTY_STUDIO_VIEW, type StudioView } from './studio-view'
import { useStudioStore } from './studio-store'

const viewOf = (id: string): StudioView => ({ ...EMPTY_STUDIO_VIEW, ...useStudioStore.getState().views[id] })

/** Reading and changing how the studio shows a chat, from anywhere, without subscribing to it. A change that changes
 *  nothing is let go, so no one redraws and nothing is written down. */
export const studioActions = {
  /** A chat's view as it is now. */
  get: viewOf,
  update: (id: string, patch: Partial<StudioView>) => {
    if (changesNothing(viewOf(id), patch)) return
    // Put last, so the views run from the chat shown longest ago to the one shown now, and the oldest go first.
    useStudioStore.setState(({ views: { [id]: was, ...others } }) => ({
      views: { ...others, [id]: { ...was, ...patch } },
    }))
  },
  /** A chat's view moved by `move`, which reads it as it is now. */
  move: (id: string, move: (view: StudioView) => Partial<StudioView>) => studioActions.update(id, move(viewOf(id))),
  /** The chats down the studio's left shown or hidden. */
  showChats: (shown: boolean) => {
    if (useStudioStore.getState().chats !== shown) useStudioStore.setState({ chats: shown })
  },
}
