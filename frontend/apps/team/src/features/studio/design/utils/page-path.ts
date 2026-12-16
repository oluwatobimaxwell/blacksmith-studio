/** An address shortened to the part that tells pages apart: its path and query, "Home" for the site's root, or the
 *  whole of it when unparsable. */
export function pagePath(address: string): string {
  try {
    const url = new URL(address)
    const path = `${url.pathname}${url.search}`
    return path && path !== '/' ? path : 'Home'
  } catch {
    return address
  }
}
