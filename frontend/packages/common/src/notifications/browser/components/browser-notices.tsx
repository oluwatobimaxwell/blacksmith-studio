import { useBrowserNotices } from '../hooks/use-browser-notices'

interface Props {
  /** Opens a page of this app, from outside its router. */
  navigate: (to: string) => void
}

/** Mounted once per app, above its router: the browser notifications for what arrives while the person is
 *  elsewhere. */
export function BrowserNotices({ navigate }: Props) {
  useBrowserNotices(navigate)
  return null
}
