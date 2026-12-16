export type Target = { kind: 'internal'; to: string } | { kind: 'external'; href: string }

/**
 * Decide whether a notification's `action_url` is in-app (client-side
 * `Link`) or off-site (new-tab `<a>`). External = a different host than
 * the page is on; protocol-relative or same-origin absolute URLs get
 * unwrapped to `pathname + search + hash` so the router can take them.
 */
export function resolveTarget(to: string): Target {
  // Bare paths / hash / query are always internal.
  if (!/^[a-z][a-z0-9+\-.]*:/i.test(to)) {
    // …but `//projects/…` is protocol-relative — a browser reads the
    // first segment as the HOST ("can't determine host"). This shape
    // comes from a baked action_url whose workspace segment was empty
    // (`{host}//projects/…`), so collapse the leading slashes back to a
    // same-app path instead of navigating off-host.
    return { kind: 'internal', to: toSameAppPath(to) }
  }
  try {
    const url = new URL(to)
    if (typeof window !== 'undefined' && url.host === window.location.host) {
      // A same-host absolute URL with an empty workspace segment parses
      // to a `//projects/…` pathname — same collapse applies.
      return {
        kind: 'internal',
        to: toSameAppPath(url.pathname + url.search + url.hash),
      }
    }
    return { kind: 'external', href: to }
  } catch {
    return { kind: 'external', href: to }
  }
}

/** Collapse a leading run of slashes to a single `/` so an accidental
 *  protocol-relative path (`//projects/…`, from an empty URL segment)
 *  stays a same-app route rather than turning its first chunk into a
 *  host the browser then fails to resolve. */
export function toSameAppPath(path: string): string {
  return path.replace(/^\/{2,}/, '/')
}
