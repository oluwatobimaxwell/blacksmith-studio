import { Box, useColorMode, useMergeRefs, type BoxProps } from '@chakra-ui/react'
import { forwardRef, memo, useEffect, useMemo, useRef } from 'react'
import { buildSrcdoc } from './build-srcdoc'
import { CANVAS_PERMISSIONS, CANVAS_SANDBOX, CANVAS_THEME_MESSAGE } from './constants'
import { canvasPalette } from './palette'

export interface SandboxFrameProps extends Omit<BoxProps, 'children'> {
  /** The agent-authored document. Injected via `srcdoc`, never fetched
   *  as a URL — a URL would give it a real origin, and the isolation
   *  depends on it not having one. */
  html: string
  /** Accessible name for the frame. */
  title: string
  /** Let the document scroll inside the frame. Off by default: a frame
   *  sized to its own content never overflows, and one that scrolls
   *  inside a chat thread swallows the wheel events meant for the
   *  thread. On for a canvas that has been handed a viewport instead of
   *  a measured height — that one is expected to overflow, and the
   *  reader has to be able to reach the rest of it. */
  allowScroll?: boolean
}

/**
 * Runs untrusted, agent-authored HTML in an isolated frame.
 *
 * The isolation is two things working together, both in
 * `./constants.ts`: an opaque origin (`sandbox="allow-scripts"` with
 * no `allow-same-origin`) so the document cannot reach the app's
 * session or DOM, and `default-src 'none'` so it has no network to
 * send anything to.
 *
 * The frame reports its own height back and forwards Escape (see
 * `useFrameMessage`), and nothing else. Those are the only inbound
 * channels, and both are validated on source identity and shape.
 *
 * Remounts whenever the document changes (`key` on the built srcdoc),
 * so a replaced canvas never inherits the previous one's running
 * scripts. Colour mode deliberately does *not* go through that path —
 * it is pushed in as a message instead, because re-navigating every
 * frame in a thread to change a few colours would discard whatever the
 * reader had typed into them.
 *
 * Not lazy-loaded. Callers decide when a frame mounts — the preview
 * waits until its bubble is near the viewport — so `loading="lazy"`
 * would add nothing but a race with `srcdoc` that leaves the frame
 * blank. Note that a mounted frame then stays mounted: keeping the
 * document alive is what preserves whatever the reader typed into it,
 * at the cost of a live document per canvas they have scrolled past.
 */
const SandboxFrameImpl = forwardRef<HTMLIFrameElement, SandboxFrameProps>(function SandboxFrame(
  { html, title, allowScroll = false, ...boxProps },
  ref,
) {
  const { colorMode } = useColorMode()
  const frameRef = useRef<HTMLIFrameElement>(null)
  const refs = useMergeRefs(ref, frameRef)

  // Read through a ref so that changing colour mode does not change
  // the srcdoc: assigning `srcdoc` re-navigates the frame whether or
  // not the `key` moved, which is the remount this is avoiding. A
  // replacement document still picks up the current mode, because
  // that rebuild is keyed on `html`.
  const modeRef = useRef(colorMode)
  modeRef.current = colorMode
  const srcdoc = useMemo(() => buildSrcdoc(html, modeRef.current), [html])

  useEffect(() => {
    frameRef.current?.contentWindow?.postMessage(
      {
        type: CANVAS_THEME_MESSAGE,
        theme: colorMode,
        variables: canvasPalette(colorMode),
        colorScheme: colorMode,
      },
      // The frame's origin is the opaque `"null"`, which cannot be
      // named as a target. Nothing secret is being sent — this is the
      // palette the document was already built with.
      '*',
    )
  }, [colorMode, srcdoc])

  return (
    <Box
      ref={refs}
      key={srcdoc}
      as="iframe"
      title={title}
      srcDoc={srcdoc}
      sandbox={CANVAS_SANDBOX}
      allow={CANVAS_PERMISSIONS}
      referrerPolicy="no-referrer"
      scrolling={allowScroll ? 'auto' : 'no'}
      w="full"
      h="full"
      border="none"
      bg="surface.canvas"
      display="block"
      onLoad={() => {
        // A mode flip while the document was still parsing would have
        // arrived before anything was listening.
        frameRef.current?.contentWindow?.postMessage(
          {
            type: CANVAS_THEME_MESSAGE,
            theme: modeRef.current,
            variables: canvasPalette(modeRef.current),
            colorScheme: modeRef.current,
          },
          '*',
        )
      }}
      {...boxProps}
    />
  )
})

/**
 * Memoised because its parent re-renders at frame rate: `scale` is a
 * continuous ResizeObserver value, and every one of those ticks would
 * otherwise have Chakra re-serialise this frame's ten style props for a
 * document whose `html`, `title` and `allowScroll` did not move.
 */
export const SandboxFrame = memo(SandboxFrameImpl)
