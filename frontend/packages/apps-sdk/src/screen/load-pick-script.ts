/** Loads Studio's script for picking an element on the screen, once, where Studio offers it. It answers only Studio
 *  framing the screen, and does nothing until asked. */
export function loadPickScript(page: Document | undefined, src: string | undefined) {
  if (!page || !src || page.querySelector(`script[src="${src}"]`)) return
  const script = page.createElement('script')
  script.src = src
  script.async = true
  page.head.append(script)
}
