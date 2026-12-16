/** A component name shorter than this is a minifier's, and says nothing. */
const MIN_NAME = 3

interface Fiber {
  type?: unknown
  return?: Fiber | null
}

/**
 * The React component that drew the element, read from React's own record on it, which a development build keeps
 * with each component's real name; '' for a page not built with React, or built for production, where names are
 * shortened away.
 */
export function elementComponent(element: Element): string {
  const key = Object.keys(element).find((name) => name.startsWith('__reactFiber$'))
  let fiber = key ? ((element as unknown as Record<string, Fiber>)[key] ?? null) : null
  while (fiber) {
    const name = nameOf(fiber.type)
    if (name) return name
    fiber = fiber.return ?? null
  }
  return ''
}

function nameOf(type: unknown): string {
  if (typeof type !== 'function' && (typeof type !== 'object' || type === null)) return ''
  const named = type as { displayName?: unknown; name?: unknown; render?: { displayName?: unknown; name?: unknown } }
  const name = named.displayName ?? named.name ?? named.render?.displayName ?? named.render?.name
  return typeof name === 'string' && name.length >= MIN_NAME && /^[A-Z]/.test(name) ? name : ''
}
