/** Whether a rail page is the one open: its own address, or, unless it must match exactly, anything under it. */
export function isRailActive(pathname: string, href: string, exact = false): boolean {
  if (pathname === href) return true
  return !exact && pathname.startsWith(`${href}/`)
}
