import { Box } from '@chakra-ui/react'
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { CANVAS_DESIGN_WIDTH, ScaledSandboxFrame } from '../../atoms'
import { ZoomControls, ZOOM_STEP, clampZoom } from '../../molecules/zoom-controls'
import { useStageCanvas, type StageViewport, type StageWindow } from './use-stage-canvas'

export interface CanvasStageProps {
  html: string
  title: string
  /** The width the document was authored against. */
  designWidth?: number
  /** The window to lay the page out in. Chosen in the chrome, which is
   *  why it is a prop: the stage is the page, not the browser. */
  viewport: StageViewport
  /** Bumped to start the document again from its first line. */
  generation?: number
  /** The frame, for a host that needs to speak to it — asking for a
   *  picture, say. The stage uses its own when none is given. */
  frameRef?: RefObject<HTMLIFrameElement | null>
  /** The window the page currently sees, whenever it changes — for the
   *  chrome's readout. */
  onWindowChange?: (window: StageWindow) => void
  /** Called when the reader presses Escape while the canvas has focus,
   *  which is where their keystrokes go once they have clicked into it.
   *  Without this the modal's own Escape is dead for exactly as long as
   *  the reader is using the canvas. */
  onEscape?: () => void
}

/**
 * Where an expanded canvas actually runs: in a browser window.
 *
 * Not a box scaled around the document. The frame is a viewport —
 * exactly the stage's height, as wide as the window the reader picked
 * — and the page lays itself out in it and scrolls inside it, the way
 * any page does in a tab. Buttons, forms and tabs in the document work
 * at their real size, because nothing is shrunk to fit.
 *
 * `fill` is edge to edge, no chrome around the page: the reader opened
 * it to see it as a page. A fixed-width window sits on the stage like a
 * device on a desk, centred, framed, and scaled down only when the
 * stage is narrower than it. See `stageWindow` for the arithmetic.
 *
 * Zoom floats over the page. On `fill` it is browser zoom — the page
 * reflows into a narrower viewport and everything gets bigger; on a
 * device it magnifies the device, and the stage's own scrolling is the
 * pan. Fit is a zoom of one, so the way back is one press. A new
 * window starts unzoomed: carrying a magnification across would open
 * it already zoomed.
 */
export function CanvasStage({
  html,
  title,
  designWidth = CANVAS_DESIGN_WIDTH,
  viewport,
  generation = 0,
  frameRef: outerFrameRef,
  onWindowChange,
  onEscape,
}: CanvasStageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const ownFrameRef = useRef<HTMLIFrameElement>(null)
  const frameRef = outerFrameRef ?? ownFrameRef
  const [zoom, setZoom] = useState(1)
  const [zoomedFor, setZoomedFor] = useState(viewport)
  if (zoomedFor !== viewport) {
    setZoomedFor(viewport)
    setZoom(1)
  }
  const window = useStageCanvas(containerRef, frameRef, {
    designWidth,
    viewport,
    zoom,
    onEscape,
  })
  const { viewportWidth, viewportHeight, scale } = window

  useEffect(() => {
    onWindowChange?.({ viewportWidth, viewportHeight, scale })
  }, [onWindowChange, viewportWidth, viewportHeight, scale])

  const isTab = viewport === 'fill'
  const scaledWidth = Math.round(viewportWidth * scale)
  const scaledHeight = Math.round(viewportHeight * scale)

  const zoomBy = useCallback((factor: number) => setZoom((current) => clampZoom(current * factor)), [])

  return (
    <Box position="relative" w="full" h="full" minH={0}>
      {/* Padding lives on this same ref'd element rather than an inner
          one — `useContentBoxSize` reads it back off computed style
          before measuring, so the two can never drift apart. It is
          also the scroller: a device magnified past the stage is
          panned by scrolling this. */}
      <Box
        ref={containerRef}
        w="full"
        h="full"
        overflow="auto"
        bg="surface.deep"
        p={isTab ? 0 : { base: 'md', md: 'xl' }}
      >
        {/* Sized through `style` rather than style props — see the
            same note in `scaled-sandbox-frame.tsx`. Both are derived
            from a continuous ResizeObserver value. */}
        <Box
          position="relative"
          mx="auto"
          overflow="hidden"
          bg="surface.canvas"
          borderWidth={isTab ? 0 : '1px'}
          borderColor="border"
          borderRadius={isTab ? 0 : 'lg'}
          boxShadow={isTab ? 'none' : 'lg'}
          style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
        >
          <ScaledSandboxFrame
            key={generation}
            ref={frameRef}
            html={html}
            title={title}
            naturalHeight={viewportHeight}
            scale={scale}
            designWidth={viewportWidth}
            allowScroll
          />
        </Box>
      </Box>
      {/* Lifted above a phone's home indicator, where `bottom` alone
          would put the controls under it. */}
      <Box
        position="absolute"
        bottom={{ base: 'md', md: 'lg' }}
        right={{ base: 'md', md: 'lg' }}
        mb="env(safe-area-inset-bottom)"
      >
        <ZoomControls
          zoom={zoom}
          onOut={() => zoomBy(1 / ZOOM_STEP)}
          onIn={() => zoomBy(ZOOM_STEP)}
          onFit={() => setZoom(1)}
        />
      </Box>
    </Box>
  )
}
