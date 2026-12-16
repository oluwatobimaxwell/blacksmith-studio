import { CodeViewer } from '../../molecules/code-viewer'

export interface CanvasSourceProps {
  html: string
}

/**
 * The document, as text.
 *
 * Present at every canvas so "what is actually running here?" is always
 * a question the reader can answer for themselves. A sandbox the user
 * has to take on faith is a weaker promise than one they can look
 * behind — and that promise is only as good as the reading experience,
 * which is why this is a real highlighted viewer rather than a wall of
 * undifferentiated grey text.
 *
 * Highlighted as `html`, which is what a canvas document always is:
 * markup with its `<style>` and `<script>` inline. Prism's markup
 * grammar highlights those embedded blocks as CSS and JavaScript on its
 * own, so the whole document reads correctly from one language.
 */
export function CanvasSource({ html }: CanvasSourceProps) {
  return <CodeViewer code={html} language="html" label="canvas.html" />
}
