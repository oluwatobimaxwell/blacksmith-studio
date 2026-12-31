import { NO_OVERLAY, sameOverlay, type AppOverlay } from '../protocol/app-overlay.js'
import { BridgeMethod } from '../protocol/bridge-method.js'
import type { RpcChannel } from './rpc-channel.js'

/** A screen's overlays: the kit's (Chakra's) drawers and dialogs, and any element an app marks as one. */
const OVERLAY = '.chakra-modal__overlay, [data-studio-overlay]'
/** What closes on Escape under each: the kit's dialog, or the marked element itself. */
const DIALOG = '.chakra-modal__content, [data-studio-overlay]'
/** Where the kit mounts them: under the body, in its portals. */
const PORTAL = '.chakra-portal, [data-studio-overlay]'

/** Watches a screen for its overlays opening and closing, telling Studio each change with the shade of the top one,
 *  and closes the top one when Studio says the person dismissed it, as Escape would. Needs no code in the app. */
export class OverlayWatch {
  private last = NO_OVERLAY
  private frame = 0
  private readonly observer: MutationObserver

  constructor(
    private readonly page: Document,
    private readonly tell: (overlay: AppOverlay) => void,
  ) {
    this.observer = new MutationObserver(this.onChange)
    this.observer.observe(page.body, { childList: true, subtree: true })
    this.check()
  }

  /** The watch for a screen where Studio dims its page around it, telling Studio over `channel` and closing the top
   *  overlay when Studio says so; none where Studio does not, or there is no page. */
  static forScreen(page: Document | undefined, channel: RpcChannel, offered: boolean | undefined) {
    if (!page?.body || !offered) return null
    const watch = new OverlayWatch(page, (overlay) => channel.notify(BridgeMethod.Overlay, overlay))
    channel.on(BridgeMethod.DismissOverlay, () => watch.dismiss())
    return watch
  }

  /** Closes the top overlay, by Escape on its dialog, which the kit's dialogs close on. */
  dismiss() {
    const dialogs = this.page.querySelectorAll<HTMLElement>(DIALOG)
    const top = dialogs[dialogs.length - 1]
    top?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }))
  }

  stop() {
    this.observer.disconnect()
    cancelAnimationFrame(this.frame)
  }

  // Only a change where overlays live is worth a look, so the screen's own renders cost a loop over their records.
  private readonly onChange = (records: MutationRecord[]) => {
    if (records.some(this.touchesOverlays)) this.schedule()
  }

  private readonly touchesOverlays = ({ target, addedNodes, removedNodes }: MutationRecord) =>
    target === this.page.body ||
    (target instanceof Element && target.closest(PORTAL) !== null) ||
    [...addedNodes, ...removedNodes].some(
      (node) => node instanceof Element && (node.matches(OVERLAY) || node.querySelector(OVERLAY) !== null),
    )

  // One check a frame however many nodes change in it: a drawer mounting adds a dozen.
  private readonly schedule = () => {
    if (!this.frame) this.frame = requestAnimationFrame(this.check)
  }

  private readonly check = () => {
    this.frame = 0
    const overlay = this.current()
    if (sameOverlay(overlay, this.last)) return
    this.last = overlay
    this.tell(overlay)
  }

  private current(): AppOverlay {
    const overlays = this.page.querySelectorAll<HTMLElement>(OVERLAY)
    const top = overlays[overlays.length - 1]
    if (!top) return NO_OVERLAY
    const style = this.page.defaultView?.getComputedStyle(top)
    return {
      open: true,
      background: style?.backgroundColor || 'transparent',
      backdropFilter: style?.backdropFilter || style?.getPropertyValue('-webkit-backdrop-filter') || 'none',
    }
  }
}
