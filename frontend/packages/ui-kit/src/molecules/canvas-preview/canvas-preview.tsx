import { Box, Flex } from '@chakra-ui/react'
import { Maximize2, ShieldCheck } from 'lucide-react'
import { useRef, useState } from 'react'
import {
  CANVAS_DESIGN_WIDTH,
  CANVAS_MAX_HEIGHT,
  canvasViewportHeight,
  IconButton,
  ScaledSandboxFrame,
  Skeleton,
  Text,
  useCanvasHeight,
} from '../../atoms'
import { CanvasCard } from '../canvas-card'
import { VersionChip } from '../version-chip'
import { ZoomControls, ZOOM_STEP, clampZoom } from '../zoom-controls'
import { usePreviewScale } from './use-preview-scale'

/** Height the preview holds before the canvas has reported its own,
 *  and while it is still being fetched. Sized so the common case
 *  doesn't visibly resettle. */
const PLACEHOLDER_HEIGHT = 260

/** The least height a preview stands at when it sizes itself.
 *
 *  A wide design scaled into a bubble comes out a strip too small to
 *  read, and a short one a sliver; the floor keeps a view a view. The
 *  document is laid out tall enough to fill the floor at the fitted
 *  scale, so a short page fills its window with its own background
 *  rather than sitting in a band of ours. Safe to do: a document
 *  measures its body, not its viewport, so the taller frame does not
 *  come back as a taller report. */
export const MIN_PREVIEW_HEIGHT = 500

export interface CanvasPreviewProps {
  title: string
  /** The document. Absent while it is being fetched, or if it could
   *  not be. */
  html?: string
  onExpand: () => void
  /** The width the document was authored against. */
  designWidth?: number
  /** Which version of the view this is. Only a later one is marked:
   *  the first is simply the view. */
  version?: number
  /** Shown in place of the canvas while the body is on its way. */
  isLoading?: boolean
  /** One line on why the document could not be shown. Falls back to
   *  the compact card, so the turn still reads as "there was a view
   *  here" rather than as a hole. */
  summary?: string
  hasError?: boolean
  /** Fixed height for the canvas area, in pixels. Unset means the
   *  preview takes whatever the scaled canvas needs, which is right in
   *  a message bubble where the canvas is the message.
   *
   *  A surface where the canvas sits among other content passes one,
   *  and gets a window of exactly that height with the *whole* canvas
   *  laid out inside it. Clipping to the height instead — which is
   *  what this did first — showed the top of a mock-up and cut the
   *  rest off mid-element, which reads as a broken render rather than
   *  a preview. */
  height?: number
}

/**
 * A canvas running live in the message bubble.
 *
 * The frame is laid out at `CANVAS_DESIGN_WIDTH` and scaled to fit the
 * bubble, so what the reader sees inline is the same layout they get
 * when they expand it, just smaller. The outer box takes the scaled
 * height, so the bubble reserves exactly the space the miniature
 * occupies and the thread doesn't jump.
 *
 * Takes the same tri-state as `CanvasModal` — document, loading,
 * couldn't-load — rather than making each caller branch on it before
 * choosing a component. The two are the same view at two sizes; a
 * caller that had to reproduce the loading and error treatment for one
 * of them would be reproducing the placeholder height with it.
 *
 * The whole preview expands, not just the button. A picture is a
 * thing people click, and an iframe swallows the click silently — so
 * the reader who tried the obvious got nothing, and the one target
 * that worked was a small button in the chrome. The canvas is covered
 * by the expand control rather than left live: at this size it is
 * something to look at, and the version you can press is the one a
 * click away.
 *
 * Zoom rides along, on hover. Reading a detail should not always cost
 * a trip to the expanded view, and the control appearing only on
 * approach keeps a page of these from turning into a page of
 * toolbars. It surfaces on focus too, or it would be a feature only a
 * mouse can reach.
 *
 * Sizing the frame to its full content height means it never opens an
 * internal scroll region, which would otherwise swallow the thread's
 * wheel events as the reader scrolls past. A canvas with no content
 * height to size to (see `useCanvasHeight`) is given a screen-shaped
 * one and clipped rather than scrolled, for the same reason.
 */
export function CanvasPreview({
  title,
  html,
  onExpand,
  designWidth = CANVAS_DESIGN_WIDTH,
  version,
  isLoading,
  summary,
  hasError,
  height: fixedHeight,
}: CanvasPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [zoom, setZoom] = useState(1)
  // Once someone has zoomed, the controls stay put rather than waiting
  // to be hovered again: they are the only way back to the fitted
  // size, and hiding them strands the reader inside their own
  // magnification.
  const isZoomed = zoom !== 1
  const { scale: widthScale, width: containerWidth } = usePreviewScale(containerRef, designWidth)
  const { height, isViewportDriven } = useCanvasHeight(frameRef, html)

  // A canvas with no height of its own gets a screen-shaped one. The
  // preview still clips rather than scrolls: this is a thumbnail with
  // an Expand button, and a scroll region here would eat the thread's
  // own scrolling as the reader passes over it.
  const measuredHeight = isViewportDriven ? canvasViewportHeight(designWidth) : (height ?? PLACEHOLDER_HEIGHT)
  // Sizing itself, the document is given at least the floor's worth of
  // height at the fitted scale. A caller's own window is exact, and
  // fits the whole document inside it instead.
  const naturalHeight = fixedHeight
    ? measuredHeight
    : Math.min(CANVAS_MAX_HEIGHT, Math.max(measuredHeight, Math.ceil(MIN_PREVIEW_HEIGHT / widthScale)))

  // Given a height to sit in, the canvas fits *both* axes of it —
  // whichever runs out first decides the scale, so the whole document
  // is in the window rather than its top few hundred pixels. Without
  // one, width is the only constraint and the box takes the height
  // that falls out.
  const fitScale = fixedHeight ? Math.min(widthScale, fixedHeight / naturalHeight) : widthScale
  const scale = fitScale * zoom
  const scaledHeight = Math.round(naturalHeight * scale)
  // Zooming out shrinks the picture, not the window it sits in.
  const boxHeight = fixedHeight ?? Math.max(MIN_PREVIEW_HEIGHT, scaledHeight)
  // Centred in whatever the fit left over, so a canvas narrower or
  // shorter than its window sits in the middle of it rather than
  // hugging the top-left with the slack all on one side.
  const offsetX = Math.max(0, Math.round((containerWidth - designWidth * scale) / 2))
  const offsetY = Math.max(0, Math.round((boxHeight - scaledHeight) / 2))
  const isMeasuring = height === null && !isViewportDriven

  // Only the terminal state may return early. Waiting for the document
  // renders the same frame the canvas will land in, because the scale
  // is measured off that element — returning a bare skeleton instead
  // leaves `containerRef` pointing at nothing, and a canvas that
  // arrives afterwards is laid out at its full design width inside a
  // narrower bubble and clipped.
  if (hasError && !html) {
    return <CanvasCard title={title} summary={summary} onOpen={onExpand} />
  }

  const isWaiting = !html || isLoading

  return (
    <Box
      ref={containerRef}
      w="full"
      borderWidth="1px"
      borderColor="border"
      borderRadius="md"
      overflow="hidden"
      bg="surface.canvas"
      sx={{
        // Revealed by the pointer being here, and by focus, so the
        // controls are reachable from the keyboard too. Left to CSS
        // rather than state: a React `onMouseLeave` counts a move onto
        // the controls as a departure in some environments, which
        // takes the buttons away from under the press landing on them.
        '&:hover .canvas-preview__zoom, &:focus-within .canvas-preview__zoom': { opacity: 1, pointerEvents: 'auto' },
      }}
    >
      <Flex
        align="center"
        gap="xs"
        px="sm"
        py="6px"
        borderBottomWidth="1px"
        borderColor="border.subtle"
        bg="surface.subtle"
      >
        <ShieldCheck size={11} color="var(--chakra-colors-ink-muted)" />
        <Text fontSize="xs" color="ink.muted" flex={1} minW={0} noOfLines={1}>
          {title} · generated, runs sandboxed
        </Text>
        {version !== undefined && version > 1 && <VersionChip version={version} />}
        <IconButton
          aria-label="Expand"
          variant="subtle"
          size="sm"
          icon={<Maximize2 size={14} />}
          onClick={onExpand}
          flexShrink={0}
        />
      </Flex>

      {/* Height through `style`, not a style prop: it is derived from a
          continuous ResizeObserver value, and a Chakra prop would put a
          new emotion class in the stylesheet for every sub-pixel width
          the bubble passes through. */}
      <Box position="relative" overflow="hidden" style={{ height: `${boxHeight}px` }}>
        {(isWaiting || isMeasuring) && <Skeleton position="absolute" inset={0} />}
        {!isWaiting && (
          <Box position="absolute" top={0} left={0} style={{ transform: `translate(${offsetX}px, ${offsetY}px)` }}>
            <ScaledSandboxFrame
              ref={frameRef}
              html={html}
              title={title}
              naturalHeight={naturalHeight}
              scale={scale}
              designWidth={designWidth}
            />
          </Box>
        )}
        {/* Over the frame, so the picture itself is the target. An
            iframe eats pointer events, so without this the obvious
            click does nothing at all. */}
        <Box
          as="button"
          type="button"
          aria-label={`Expand ${title}`}
          onClick={onExpand}
          position="absolute"
          inset={0}
          w="full"
          cursor="zoom-in"
          _focusVisible={{ boxShadow: 'outline', outline: 'none' }}
        />
        {/* After the overlay, so a press lands here rather than on
            the expand beneath it. `ZoomControls` stops the click as
            well — order alone would leave the behaviour resting on
            which element happens to be painted last. */}
        <Box
          className="canvas-preview__zoom"
          position="absolute"
          bottom="sm"
          right="sm"
          opacity={isZoomed ? 1 : 0}
          pointerEvents={isZoomed ? 'auto' : 'none'}
          transition="opacity 120ms ease-out"
        >
          <ZoomControls
            zoom={zoom}
            onOut={() => setZoom((z) => clampZoom(z / ZOOM_STEP))}
            onIn={() => setZoom((z) => clampZoom(z * ZOOM_STEP))}
            onFit={() => setZoom(1)}
          />
        </Box>
      </Box>
    </Box>
  )
}
