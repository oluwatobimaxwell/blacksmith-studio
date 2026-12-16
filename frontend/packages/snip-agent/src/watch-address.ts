/** How often the address is looked at where the browser cannot say it changed. */
const POLL_MS = 400

/**
 * Calls back each time the page's address changes without the page loading again: links and history in a single-page
 * app, and the hash. The browser's Navigation API says so where it has one; elsewhere the address is looked at
 * often. A page that loads again starts the agent anew, which says where it is then. Returns how to stop.
 */
export function watchAddress(page: Window, onChange: (href: string) => void): () => void {
  let last = page.location.href
  const check = () => {
    const href = page.location.href
    if (href === last) return
    last = href
    onChange(href)
  }
  const navigation = (page as Window & { navigation?: EventTarget }).navigation
  if (navigation) {
    navigation.addEventListener('currententrychange', check)
    return () => navigation.removeEventListener('currententrychange', check)
  }
  const timer = page.setInterval(check, POLL_MS)
  return () => page.clearInterval(timer)
}
