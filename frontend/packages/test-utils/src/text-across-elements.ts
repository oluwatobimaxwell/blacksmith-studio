/**
 * Matches the innermost element whose whole text is `text`, however
 * many spans it is split across — a syntax-highlighted line of code,
 * say, where each token is its own element.
 */
export function textAcrossElements(text: string) {
  return (_content: string, element: Element | null) =>
    element?.textContent === text && ![...element.children].some((child) => child.textContent === text)
}
