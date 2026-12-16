# Snipping through a script in the page

**Status:** phases 1–3 and 5 built (area snips, following the page, picking an element, feature environments adding the script); phase 4 planned · **Part of:** [design review](design-review.md), design notes

A test environment can load one small script of ours. With it, the studio snips the framed page without asking to
share the tab, picks single elements, and follows the page as the reviewer clicks around. Pages without it keep the
screen-capture snip.

## Why a script

A page cannot read the pixels of another site in a frame; no library gets around that. The framed page can draw its
own DOM, though. So the drawing happens inside it, and the image comes back to the studio by `postMessage`. Marker.io
lands on the same split: a script in the page, an extension, or the browser's capture.

## Decisions

- **SnapDOM draws the page.** `@zumer/snapdom` (MIT, maintained): styles, fonts, pseudo-elements and shadow DOM kept,
  PNG out. Chosen over html2canvas (older, slower), html-to-image and modern-screenshot (fine, less faithful), and
  dom-to-image (abandoned).
- **One script, one line.** `frontend/packages/snip-agent`, built with Vite as a single classic script with SnapDOM
  bundled (319 KB, 110 KB gzipped), written into the team app's `public/` (gitignored, built before the app, never
  cached by turbo) and served at `/snip.js`. A page adds
  `<script src="https://team.blacksmithexp.dev/snip.js" async></script>`. Our preview environments add it themselves
  once they exist.
- **It does nothing unless framed by us.** No UI and no network. It answers the origin it was loaded from, which is
  the studio's own, and any listed in the tag's `data-allow-origin` (a local dev studio). On starting it says it is
  there to each of those origins, which the browser delivers only to a parent that has one: a hello sent before the
  `async` script loaded is answered all the same.
- **Both sides check who they talk to.** The script answers only an allowed `event.origin`, and posts to that origin,
  never `*`. The studio takes messages only from the frame's `contentWindow` and the test environment's origin.
- **A versioned protocol.** Every message is `{ source: 'blacksmith-snip', v: 1, type, ... }`:

  | From → to | `type` | Carries |
  | --- | --- | --- |
  | studio → page | `hello` | |
  | page → studio | `ready` | the page's address, `devicePixelRatio`, what it can do (`area`, `element`) |
  | page → studio | `navigated` | the new address, as the reviewer clicks around |
  | studio → page | `snip` | a request id and an area, in the page's viewport CSS pixels |
  | studio → page | `pick` | a request id: the page highlights elements under the pointer until one is clicked or Esc |
  | page → studio | `snipped` | the id, the PNG as a transferred `ArrayBuffer`, its area, and for a pick the element's selector and size |
  | page → studio | `failed` | the id, and why in words |

- **The studio adds a source, nothing else.** A `frameScriptSource` joins `bestSnipSource()` ahead of the capture
  sources whenever the handshake answered. The overlay and the drag stay as they are; the area goes to the page
  instead of a capture. `useFrameAgent` owns the handshake and requests: ready or not, the page's address, `snip`, `pick`.
- **What the script makes possible besides.** The address bar follows the page (`navigated`), which today it cannot.
  "Pick an element" joins Snip on the bar, only when the script answered. A note keeps a picked element as
  `DesignNote.element` (`{ selector, width, height }`), for the teammate to find it in the code.
- **Telling teams about it.** The Test environment setting shows the line to add, and whether the page has it: "Snips
  without asking" once a handshake has answered.

## Pages in the app

A page artifact (`docs/artifact-formats.md`) runs in a `srcdoc` frame with our script added to what is shown, so an
element on it can be picked and asked about. Its frame's origin is opaque: the studio takes its messages from `"null"`,
only from that frame's window, and posts to `*`. The script itself checks nothing new: the studio's origin is the one
it was loaded from.

## Boundaries

- **Drawn, not photographed.** The page is redrawn from its DOM: backdrop blur, some filters, `<canvas>`/WebGL and
  video can differ. Images and fonts from other origins need CORS to appear; SnapDOM's proxy option is not used, as it
  sends the page's assets to a third party.
- **Area snips draw only the area.** SnapDOM's `clip` takes the area in page coordinates (the viewport area moved by
  the scroll) and skips what lies outside it, so a long page is not drawn whole.
- **Not a security boundary on the page's side.** The script only shows what is already on screen to an origin the
  page chose to allow. It reads nothing else and sends nothing on its own.
- **Never for production sites.** The setting says so: the line is for test environments.

## Phases

1. **The script and area snips (built).** `snip-agent` package and build, served at `/snip.js`; the handshake, `snip`,
   `failed`; `useFrameAgent` and `frameScriptSource`. Checked end to end with a page on a second origin: the area
   dragged came back exact at the screen's density, and the tab was never shared.
2. **Following the page (built).** The script says `navigated` when the address changes without a load (the
   Navigation API, or a look every 400 ms where there is none), and `ready` after a load. The address goes into the
   studio's URL, so the bar, a new note and a reload of the studio all agree with the page. The frame is navigated only
   to an address opened from the bar or a note; one the page reported is where it already is, so it is not loaded
   again. Reload loads the page it is on. Checked in Chromium across two origins: `pushState`, a hash and a new page.
3. **Picking an element (built).** `pick` and `unpick` from the studio, `picked` back; `ready` says `can: ['area',
   'element']`, so the protocol stays at v1. In the page the element under the pointer is outlined from a shadow root
   of its own, with its tag and size; a click picks it, Escape gives up, and the page sees no presses meanwhile. The
   element is drawn as it shows on screen and described (`describeElement`): a selector, its test id or id when unique,
   else tag and classes up its ancestors until unique; its text; its size; and its React component when a development
   build still names it. Pick (P) on the bar beside Browse and Snip; a pick opens the note at once with the element's
   picture, drawing a click away. `DesignNote.element` keeps it, with a database default so a server on the code before
   it saves notes all the same, and the teammate's line names it. The script is built with every non-ASCII character
   escaped, as a page with no charset reads it in its own encoding. Checked in the browser on a page from a second
   origin.
4. **The setting.** The line to copy, and whether the page answers.
5. **Feature environments add it themselves (built).** The runner's Traefik carries our plugin, `review`
   (`backend/services/machine_agent/router_plugin`, Go, loaded as a local plugin). A feature environment's deploy
   sends `review` with each route (`ReviewScript`); its router then puts the script first in each HTML page's head,
   drops `X-Frame-Options` and always sets `frame-ancestors 'self' <studio>`, so only the studio may frame a page,
   even one with no policy of its own; adds the script's origin to the page's script sources; and sends cookies
   `SameSite=None; Secure; Partitioned` so a sign-in works inside the frame, kept in the studio's partition. Only page
   requests are asked for uncompressed; assets keep their compression. A page streams on once its head has gone by,
   and one with no head in its first 256 KB goes on unchanged, so nothing is held whole. Ranges, compressed pages,
   304s and websockets pass through. Never on staging or production. A router started with another version of the
   plugin is pulled, then started again on the next deploy, a few seconds without traffic; one whose plugin could not
   be put in it is taken away rather than started without it. Checked against Traefik v3.6 with a gzipping nginx and
   a websocket server behind it.
   - **Left as it is:** in a browser without partitioned cookies, `SameSite=None` makes a feature environment's
     cookies third-party ones, open to cross-site requests. Feature environments hold a copy of staging's data, not
     production's.

## Open

- Whether to load SnapDOM only when the first snip is asked for, to make the script itself tiny.
- Whether the line should carry the project (`?p=<id>`), so a page can be told which project it belongs to.
