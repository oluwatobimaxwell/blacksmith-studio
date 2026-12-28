/** A CONNECT target's host, without IPv6 brackets, and its port. */
export function splitHost(target) {
  const at = target.lastIndexOf(':')
  return at < 0 ? [target, ''] : [target.slice(0, at).replace(/^\[|\]$/g, ''), target.slice(at + 1)]
}
