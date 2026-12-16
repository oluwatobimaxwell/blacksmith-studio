import type { ArrivedNotice } from './arrived-notice'

/** Pops `notice` up as a browser notification. Tagged with its id, so two tabs showing it show it once. */
export function showNotice(notice: ArrivedNotice, onClick: () => void): void {
  const shown = new Notification(notice.title, { body: notice.body, tag: notice.id })
  shown.onclick = () => {
    window.focus()
    onClick()
    shown.close()
  }
}
