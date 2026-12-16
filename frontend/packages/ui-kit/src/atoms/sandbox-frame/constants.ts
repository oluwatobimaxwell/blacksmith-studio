/**
 * The sandbox contract for agent-authored canvases.
 *
 * Kept in one file, apart from the component, because this is the part
 * that has to be reviewed as a whole rather than read past. Loosening
 * any single value here is what would break the isolation, so each one
 * says what it is holding shut.
 */

/**
 * `allow-scripts` and `allow-forms` — nothing else.
 *
 * `allow-same-origin` must NEVER be added. The two together are
 * equivalent to no sandbox at all: a same-origin frame can reach its
 * own `<iframe>` element through `window.frameElement` and strip the
 * `sandbox` attribute off itself. Without it the document gets an
 * opaque origin — no app cookies, no `localStorage` (access throws),
 * no reading the parent DOM, no same-origin requests.
 *
 * `allow-forms` is granted so that generated *interfaces* work, not
 * just diagrams. Without it a `<form>` still renders and its inputs
 * still type, but the `submit` event never fires at all — so an agent
 * writing an ordinary search box or settings panel gets a control that
 * silently does nothing, which is the worst failure mode available.
 * It is safe to grant because `form-action 'none'` in the CSP below
 * refuses the submission itself: verified against a form pointing at a
 * remote action with no `preventDefault`, which fired its handler and
 * went nowhere.
 *
 * Still deliberately absent: `allow-popups` (no new windows),
 * `allow-modals` (no `alert` freezing the tab), `allow-top-navigation`
 * (cannot navigate the app away), `allow-downloads`,
 * `allow-pointer-lock`, `allow-presentation`.
 */
export const CANVAS_SANDBOX = 'allow-scripts allow-forms'

/**
 * How a document we did *not* wrap is framed.
 *
 * Stricter than `CANVAS_SANDBOX`, not looser, and the difference is the
 * CSP. A canvas is authored here — we build its `srcdoc` and put the
 * policy below at the top of it — so `allow-forms` can be granted
 * knowing `form-action 'none'` will refuse the submission itself. A
 * document fetched from a URL carries whatever headers its own server
 * sent, which for an uploaded file is none of ours; there is no policy
 * underneath to catch a form, so the capability is not given.
 *
 * `allow-popups` is withheld for the same reason it is withheld from a
 * canvas: a window opened by untrusted content is a phishing surface,
 * and no amount of framing chrome survives it.
 */
export const UNTRUSTED_DOCUMENT_SANDBOX = 'allow-scripts'

/**
 * No network egress of any kind.
 *
 * `default-src 'none'` is the whole point: no remote script, no
 * stylesheet, no font, no image, no `fetch`, no WebSocket, no beacon.
 * A canvas therefore has no channel to send anything it can see
 * anywhere, which is what makes running untrusted code in an
 * authenticated app tolerable.
 *
 * `script-src` and `style-src` allow `'unsafe-inline'` because the
 * document is entirely inline by construction. `'unsafe-eval'` is
 * withheld.
 */
export const CANVAS_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  'img-src data:',
  'font-src data:',
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

/**
 * Permissions Policy for the frame element. Empty denies every
 * delegatable feature — camera, microphone, geolocation, payment,
 * display capture.
 */
export const CANVAS_PERMISSIONS = ''

/**
 * The width a canvas is laid out at when it doesn't name its own.
 *
 * A canvas is always laid out at a fixed width and then scaled, never
 * reflowed to fit — so the reader sees a faithful miniature in the
 * bubble and the same layout again when they expand it.
 *
 * Which width, though, is the canvas's business rather than ours: a
 * phone screen and an admin dashboard are not the same shape, and
 * forcing both to 900px would misrepresent one of them. Agents declare
 * a width and this is only the fallback.
 */
export const CANVAS_DESIGN_WIDTH = 900

/**
 * The one message the parent will accept from a canvas.
 *
 * Sizing the frame to its content is what keeps a canvas from opening
 * its own scroll region inside a chat thread, and only the document
 * knows how tall it is. Note that dropping this listener would not
 * take the channel away — any framed document can call
 * `parent.postMessage` regardless — so the protection is the strict
 * validation in `useCanvasHeight` (source identity, exact shape,
 * clamped range), not the absence of a handler.
 */
export const CANVAS_HEIGHT_MESSAGE = 'blacksmith:canvas-height'

/**
 * The one message the parent will accept *from* a reader, by way of a
 * canvas.
 *
 * Keyboard events go to the document that has focus, and once a reader
 * clicks into a canvas that is the canvas — so the app's own Escape
 * stops working while they are using the thing Escape is for. The frame
 * forwards that single key back out, and nothing else: not the
 * keystroke, not which element had focus, not what they typed.
 *
 * A canvas can therefore ask to be closed at any time, which is worth
 * saying out loud. Closing the view it is being shown in is the whole
 * of what that gets it.
 */
export const CANVAS_ESCAPE_MESSAGE = 'blacksmith:canvas-escape'

/**
 * The one message the host sends *into* a canvas.
 *
 * Everything else here is about what a canvas may say to us; this is
 * the other direction, and it exists so that changing the app's colour
 * mode does not have to change the document.
 *
 * The palette is baked into the `srcdoc` at mount, and `srcdoc` is what
 * the frame is keyed on — so folding the colour mode into it means a
 * theme toggle re-navigates every frame in the thread, restarting each
 * canvas's scripts and discarding whatever the reader had typed into
 * them. That is a steep price for a colour change, and the same
 * mounted-frames-stay-mounted reasoning that keeps a scrolled-past
 * canvas alive applies here.
 */
export const CANVAS_THEME_MESSAGE = 'blacksmith:canvas-theme'

/**
 * The host asking a canvas for a picture of itself.
 *
 * The host cannot draw the document: the frame has an opaque origin, so
 * its DOM is off limits, which is the whole point of the sandbox. The
 * document can draw itself, though — serialise its own markup into an
 * SVG, paint that onto a canvas of its own, and hand back the pixels.
 * So the request goes in, and `CANVAS_SNAPSHOT_RESULT_MESSAGE` comes
 * back with a `data:` image the host will only ever offer as a
 * download, never navigate to.
 *
 * Carries a `requestId` the result echoes, so two captures in flight
 * cannot answer each other.
 */
export const CANVAS_SNAPSHOT_MESSAGE = 'blacksmith:canvas-snapshot'
export const CANVAS_SNAPSHOT_RESULT_MESSAGE = 'blacksmith:canvas-snapshot-result'

/** How long the host waits for the picture before giving up. A page of
 *  a few thousand pixels rasterises in well under a second; a document
 *  that never answers is one that has replaced `postMessage`. */
export const CANVAS_SNAPSHOT_TIMEOUT_MS = 15_000

/** Ceiling on the image the host will accept, in characters of data
 *  URL. A hostile document could otherwise post a gigabyte and have
 *  the host hold it. */
export const CANVAS_SNAPSHOT_MAX_CHARS = 40_000_000

/** Most pixels a snapshot is rendered at, before the scale is reduced
 *  to fit. Past this a browser refuses the canvas or the tab stalls. */
export const CANVAS_SNAPSHOT_MAX_PIXELS = 16_000_000

/** Bounds for a reported height. A canvas cannot make itself invisible
 *  or tall enough to push the rest of the thread off the page. */
export const CANVAS_MIN_HEIGHT = 80
export const CANVAS_MAX_HEIGHT = 4000

/**
 * Height changes smaller than this are not worth a re-render.
 *
 * A sub-pixel reflow inside the document should not cost the thread a
 * layout pass, and a document oscillating by a pixel between two
 * roundings should not cost it one every frame.
 */
export const CANVAS_HEIGHT_TOLERANCE = 2

/**
 * Consecutive rounds of a document asking to be the same amount taller
 * than the host just made it, before the host stops believing it has an
 * intrinsic height at all.
 *
 * Auto-sizing is a fixed-point problem: the host lays the document out
 * at the height it reported, and the document measures itself inside
 * that. For a document sized by its content that settles on the first
 * or second pass. For one sized against the viewport — `min-height:
 * 100vh` inside the shell's body padding, the single most common thing
 * an agent writes for a full-page interface — it never settles: each
 * round adds the padding again and the document asks to be 48px taller
 * than it was just given, all the way to `CANVAS_MAX_HEIGHT`. Measured:
 * 79 rounds, 308px to 4048px, and every round is a re-render of the
 * whole conversation.
 *
 * A *repeating gap* is what separates that from an honest canvas whose
 * height changes because the reader opened something: the honest one
 * asks for a different amount each time and settles, while a document
 * chasing its own viewport asks for exactly the same amount forever.
 * Counting rounds rather than measuring elapsed time is deliberate —
 * how fast the rounds arrive is a fact about the machine's load, not
 * about the document.
 *
 * Reaching this is therefore not a failure to handle. It is the
 * document saying it has no height of its own, and the answer is to
 * stop asking and give it a viewport instead.
 */
export const CANVAS_CHASE_LIMIT = 3

/**
 * Messages passed on from one frame per window, and the window.
 *
 * A frame can `postMessage` as fast as it likes — a hostile canvas sent
 * 300,000 in two seconds in testing — and while the browser delivers
 * them without trouble, a host that turned each one into React work
 * would not survive it. Enforced in `useFrameMessage`, so every channel
 * out of a canvas is covered rather than only the one where the problem
 * was first noticed.
 */
export const CANVAS_MESSAGE_BUDGET = 240
export const CANVAS_MESSAGE_WINDOW_MS = 1000

/**
 * The shape a canvas is given when it has no height of its own.
 *
 * 16:10 — a screen. A document that sizes itself against the viewport
 * is asking for a viewport, and this is the one it gets wherever the
 * host has no better answer. The expanded view does have a better
 * answer (the stage's own aspect) and uses that instead.
 */
export const CANVAS_VIEWPORT_RATIO = 0.625

/**
 * The height to lay a canvas out at when it has none of its own.
 *
 * Shaped like the space it is going into where the caller knows that
 * shape, and like a generic screen where it does not. Both surfaces
 * resolve this the same way on purpose: a canvas that reads as a phone
 * mock-up in the bubble and a widescreen dashboard when expanded is the
 * same canvas telling the reader two different things.
 */
export function canvasViewportHeight(designWidth: number, container?: { width: number; height: number }): number {
  if (!container || container.width <= 0 || container.height <= 0) {
    return Math.round(designWidth * CANVAS_VIEWPORT_RATIO)
  }
  return Math.round(designWidth * (container.height / container.width))
}
