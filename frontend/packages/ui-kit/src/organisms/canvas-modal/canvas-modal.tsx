import { Flex, useBreakpointValue } from '@chakra-ui/react'
import { Suspense, lazy, useCallback, useRef, useState, type ReactNode, type RefObject } from 'react'
import {
  CANVAS_DESIGN_WIDTH,
  Modal,
  ModalContent,
  ModalOverlay,
  Spinner,
  Text,
  saveSnapshot,
  useCanvasSnapshot,
  useToast,
} from '../../atoms'
import { SplitScreen } from '../../layouts/split-screen'
import { CanvasChrome } from './canvas-chrome'
import { CanvasChromeCompact } from './canvas-chrome-compact'
import { CanvasStage } from './canvas-stage'
import { defaultStageViewport, type StageViewport, type StageWindow } from './use-stage-canvas'

// Split out rather than imported directly: `CanvasSource` pulls in the
// syntax highlighter and its bundled grammars, and it sits on the
// conversation surface — every reader would parse that on load to
// serve the few who open "View source".
const CanvasSource = lazy(() => import('./canvas-source').then((m) => ({ default: m.CanvasSource })))

export interface CanvasModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  /** The document. Undefined while it's still being fetched. */
  html: string | undefined
  isLoading?: boolean
  errorMessage?: string | null
  /** The width the document was authored against. */
  designWidth?: number
  /** Which version of the view this is; only a later one is marked. */
  version?: number
  /** Controls the host wants in the header, left of the source toggle.
   *  A slot rather than props because what can be done *with* a view —
   *  filing it against a sprint, say — is the product's business, and
   *  the kit knowing about sprints would be the wrong direction. */
  actions?: ReactNode
}

/**
 * Where an agent-authored view actually runs, at full size.
 *
 * Full-screen rather than a centred card: a canvas is the thing the
 * reader expanded to look at, and every pixel spent on a surrounding
 * card is a pixel taken from the diagram. One strip of chrome stays,
 * laid out like a browser's — it is the only thing distinguishing a
 * generated document from our own UI, so a canvas never occupies the
 * viewport unlabelled, and it is where the reader picks the window
 * the page is opened in.
 *
 * The `SandboxFrame` here mounts only while the modal is open, so
 * expanding a canvas never leaves a second copy of it running behind
 * the thread.
 */
export function CanvasModal({
  isOpen,
  onClose,
  title,
  html,
  isLoading = false,
  errorMessage = null,
  designWidth = CANVAS_DESIGN_WIDTH,
  version,
  actions,
}: CanvasModalProps) {
  const [isSourceOpen, setIsSourceOpen] = useState(false)
  // The reader's pick, or nothing: the default depends on the design
  // width, which arrives with the document rather than with the modal,
  // so it is derived at render time rather than chosen once at mount.
  // A new document starts with a fresh pick.
  const [choice, setChoice] = useState<StageViewport | null>(null)
  const [chosenFor, setChosenFor] = useState(html)
  if (html !== chosenFor) {
    setChosenFor(html)
    setChoice(null)
  }
  const viewport = choice ?? defaultStageViewport(designWidth)
  const [generation, setGeneration] = useState(0)
  const [window, setWindow] = useState<StageWindow | null>(null)
  const onWindowChange = useCallback((next: StageWindow) => setWindow(next), [])
  const frameRef = useRef<HTMLIFrameElement>(null)
  const { capture, isCapturing } = useCanvasSnapshot(frameRef)
  // Decided here rather than with responsive `display` on two bars:
  // both would be in the DOM, and every control would exist twice.
  const isCompact = useBreakpointValue({ base: true, md: false }, { ssr: false, fallback: 'base' }) ?? true
  const Chrome = isCompact ? CanvasChromeCompact : CanvasChrome
  const toast = useToast()
  // The picture is the page as it stands — what the reader typed,
  // which tab they opened — at the width of the window they chose.
  const download = useCallback(async () => {
    try {
      saveSnapshot(await capture(), title, version)
    } catch {
      toast({
        title: "Couldn't capture this view",
        description: 'Try again, or take a screenshot of it expanded.',
        intent: 'danger',
      })
    }
  }, [capture, title, version, toast])

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="full" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent bg="surface.deep" borderRadius={0} m={0} maxW="100vw">
        {/* `dvh` where it exists: on a phone `100vh` is the height
            with the browser bars hidden, so the bottom of the stage —
            and the zoom controls on it — sat under the bar. */}
        <Flex
          direction="column"
          minH={0}
          sx={{
            height: '100vh',
            '@supports (height: 100dvh)': { height: '100dvh' },
          }}
        >
          <Chrome
            title={title}
            designWidth={designWidth}
            viewport={viewport}
            onViewportChange={setChoice}
            readout={window && html ? `${window.viewportWidth} × ${window.viewportHeight}` : undefined}
            version={version}
            onReload={() => setGeneration((current) => current + 1)}
            onDownload={html && !isLoading ? download : undefined}
            isDownloading={isCapturing}
            isSourceOpen={isSourceOpen}
            canShowSource={!!html}
            onToggleSource={() => setIsSourceOpen((open) => !open)}
            onClose={onClose}
            actions={actions}
          />
          {/* Purely the two-pane layout primitive here — no `onClose` /
              `rightHeader` passed in, so `SplitScreen` renders no chrome
              of its own. The bar above already owns the single
              "View source" / "Hide source" toggle; giving the panel a
              second, its-own close control would just be two ways to
              do the same thing. */}
          {/* Gated on `isSourceOpen`, not just collapsed: `SplitScreen`
              renders `right` unconditionally and hides it at zero
              width, so an ungated pane would tokenise the whole
              document and mount a node per line on every expand —
              paid by everyone, used by the few who open it. */}
          <SplitScreen
            isOpen={isSourceOpen}
            rightWidth={{ base: 'full', md: '420px' }}
            right={
              isSourceOpen && html ? (
                <Suspense fallback={null}>
                  <CanvasSource html={html} />
                </Suspense>
              ) : null
            }
          >
            <CanvasBody
              html={html}
              title={title}
              isLoading={isLoading}
              errorMessage={errorMessage}
              designWidth={designWidth}
              viewport={viewport}
              generation={generation}
              frameRef={frameRef}
              onWindowChange={onWindowChange}
              onClose={onClose}
            />
          </SplitScreen>
        </Flex>
      </ModalContent>
    </Modal>
  )
}

function CanvasBody({
  html,
  title,
  isLoading,
  errorMessage,
  designWidth,
  viewport,
  generation,
  frameRef,
  onWindowChange,
  onClose,
}: Pick<CanvasModalProps, 'html' | 'title' | 'isLoading' | 'errorMessage' | 'designWidth' | 'onClose'> & {
  viewport: StageViewport
  generation: number
  frameRef: RefObject<HTMLIFrameElement | null>
  onWindowChange: (window: StageWindow) => void
}) {
  if (errorMessage) {
    return (
      <Flex h="full" w="full" align="center" justify="center">
        <Text fontSize="sm" color="ink.muted" px="lg" textAlign="center">
          {errorMessage}
        </Text>
      </Flex>
    )
  }
  if (isLoading || !html) {
    return (
      <Flex h="full" w="full" align="center" justify="center">
        <Spinner />
      </Flex>
    )
  }
  return (
    <CanvasStage
      html={html}
      title={title}
      designWidth={designWidth}
      viewport={viewport}
      generation={generation}
      frameRef={frameRef}
      onWindowChange={onWindowChange}
      onEscape={onClose}
    />
  )
}
