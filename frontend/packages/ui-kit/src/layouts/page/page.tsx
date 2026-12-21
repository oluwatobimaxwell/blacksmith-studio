import { useMemo, type ElementType, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Alert } from '../../atoms/alert'
import { IconButton } from '../../atoms/icon-button'
import { WidthToggle } from '../../atoms/width-toggle'
import { useLocalStorage } from '../../hooks/use-local-storage'
import { PageRailContext } from './page-rail-context'
import { PageWidthContext } from './page-width-context'
import { Breadcrumb, type BreadcrumbItemData } from '../../atoms/breadcrumb'
import { Flex, type FlexProps } from '../../atoms/flex'
import { PageHeader } from '../../organisms/page-header'
import { SplitScreen } from '../split-screen'
import { HostedPanel, PanelChrome, usePanelHost } from '../panel-host'

export type PageSize = 'sm' | 'md' | 'lg' | 'xl'

/**
 * The content rail each named size resolves to. Exported because a
 * full-bleed `hero` has to line its own words up with the column
 * underneath it, and a band that guesses the number is a band that
 * sits twenty pixels off.
 */
export const PAGE_SIZE_MAX_W: Record<PageSize, string> = {
  sm: '640px',
  md: '720px',
  lg: '1040px',
  xl: '1200px',
}

/** How wide a page's right-hand detail panel opens: the whole screen on a
 *  phone, a column beside the page from tablets up. */
export const PAGE_DETAIL_WIDTH = { base: '100%', md: '520px', xl: '600px' }

export interface PageProps extends Omit<FlexProps, 'children' | 'title'> {
  /** Optional eyebrow rendered on the auto-built `PageHeader`. */
  eyebrow?: ReactNode
  /** Optional title rendered on the auto-built `PageHeader`. */
  title?: ReactNode
  /** Optional description rendered on the auto-built `PageHeader`. */
  description?: ReactNode
  /**
   * Override the default header entirely. Useful when the page wants
   * actions next to the title or a custom layout.
   */
  header?: ReactNode
  /**
   * Structured breadcrumb items rendered above the header. Pair with
   * `breadcrumbLinkAs={Link}` for react-router client-side navigation.
   */
  breadcrumbItems?: BreadcrumbItemData[]
  /** Component used to render breadcrumb links. Defaults to `<a>`. */
  breadcrumbLinkAs?: ElementType
  /**
   * Renders a `×` in the top-right that calls this. For a page somebody
   * arrives at from somewhere and is expected to leave again — a
   * detail view opened off a list, not a destination in the rail.
   *
   * Named to match `FocusLayout.onClose`, which does the same thing for
   * full-bleed surfaces.
   *
   * Where it lands depends on who built the header. When the page gives
   * `title` / `description` and lets this component build one, the close
   * rides the header's actions slot and lines up with the title. When
   * the page brings its own `header`, that header may already have
   * something on its right — a figure, a set of actions — so the close
   * falls back to the breadcrumb row rather than crowding it.
   */
  onClose?: () => void
  /** What the close button announces. Say what is being left when
   *  "Close" would be ambiguous. */
  closeLabel?: string
  /**
   * Override the auto-built breadcrumb entirely. Use this when the page
   * needs a custom breadcrumb composition that `breadcrumbItems` can't
   * express.
   */
  breadcrumb?: ReactNode
  /** Actions on the breadcrumb's row, at its right: for a page with no
   *  header to carry them. */
  breadcrumbActions?: ReactNode
  /** Named page width. `md` (720px) is the prose default, `sm`
   *  (640px) for form-heavy flows, `lg` (1040px) for card grids and
   *  dashboards, `xl` (1200px) for wide board and table views. Reach
   *  for `contentMaxW` only when none of these fit. */
  size?: PageSize
  /** Free-form override for the content rail max width. Use only when
   *  `size` can't express what you need (e.g. fluid `100%`). Wins over
   *  `size` when both are provided. */
  contentMaxW?: FlexProps['maxW']
  /** Lets somebody widen the page to the whole screen with a button in
   *  its top row, remembered under this key. The page eases between the
   *  two widths. */
  widenKey?: string
  /** The page puts its width toggle itself, with `PageWidthToggle`, rather than in its top row. */
  hasOwnWidthToggle?: boolean

  /**
   * Error to surface above the content. Rendered in a danger `Alert`.
   * Content (or the loading state) still renders beneath so the user
   * has something to act on.
   */
  errorMessage?: string | null
  /**
   * When true, render `loadingState` instead of `children`. The header
   * and any `errorMessage` still show.
   */
  isLoading?: boolean
  /**
   * The page has nothing on it yet: only its empty state shows, with no
   * breadcrumb, header or hero above it, the same on every page.
   */
  isEmpty?: boolean
  /**
   * What to render while `isLoading` is true. Typically a stack of
   * `Skeleton`s mirroring the real layout.
   */
  loadingState?: ReactNode
  /**
   * Full-bleed band above the content rail — a hero, typically.
   * Rendered outside the rail so it can span the viewport while its
   * own contents line up with the column beneath it.
   *
   * Same "only when supplied" rule as {@link footer}.
   */
  hero?: ReactNode
  /**
   * Pinned to the bottom of the page's scroll container — a sticky
   * save bar, typically. Rendered *outside* the content rail, so it
   * spans the full width and sits flush at the bottom rather than
   * inheriting the rail's max-width and padding and reading as one
   * more block in the column.
   *
   * Only changes the DOM when supplied: without it the page is the
   * bare content rail it has always been.
   */
  footer?: ReactNode

  // ── Optional right-side detail panel ───────────────────────────────
  // Same shape as `ConversationScreen`'s detail slot. When `detail` is
  // provided, the page wraps its content in a `SplitScreen` so the
  // panel slides in from the right. The route should opt into fluid
  // mode (`handle: { fluid: true }`) so the panel can fill the
  // viewport edge-to-edge.

  /** Detail panel content. Presence of this prop activates split mode. */
  detail?: ReactNode
  /** Whether the detail panel is open. */
  isDetailOpen?: boolean
  /** Fires when the panel's close button is clicked. */
  onDetailClose?: () => void
  /** Header content for the detail panel (sits next to the close button). */
  detailHeader?: ReactNode
  /** Float the panel's chrome over its content rather than stacking a
   *  bar above it — see `Toolbar.overlay`. For a panel that opens on a
   *  full-bleed portrait. */
  detailHeaderOverlay?: boolean
  /** Detail panel width when open. Responsive object supported. */
  detailWidth?: string | number | Record<string, string | number>
  /** localStorage key for the user-resized detail panel width. */
  persistDetailWidthKey?: string
  /** Detail panel background. `surface.panel` by default. */
  detailBg?: string

  children?: ReactNode
}

/**
 * The standard centered page rail every dashboard-style screen sits
 * inside: max-width wrapper, responsive padding, optional `PageHeader`,
 * built-in error + loading slots, optional right-side detail panel.
 *
 * For chat / immersive surfaces, use `ConversationScreen` /
 * `SplitScreen` directly — this component is for content-rail pages.
 */
export function Page({
  eyebrow,
  title,
  description,
  header,
  breadcrumb,
  breadcrumbItems,
  breadcrumbLinkAs,
  breadcrumbActions,
  onClose,
  closeLabel,
  size = 'md',
  contentMaxW,
  errorMessage,
  isLoading,
  isEmpty = false,
  loadingState,
  hero,
  footer,
  detail,
  isDetailOpen,
  onDetailClose,
  detailHeader,
  detailHeaderOverlay = false,
  detailWidth,
  detailBg = 'surface.panel',
  persistDetailWidthKey,
  widenKey,
  hasOwnWidthToggle = false,
  children,
  ...rest
}: PageProps) {
  const [isWide, setWide] = useLocalStorage(widenKey ? `page-wide:${widenKey}` : null, false)
  const panelHost = usePanelHost()
  const isWidened = Boolean(widenKey) && isWide
  const resolvedMaxW = contentMaxW ?? (isWidened ? '100%' : PAGE_SIZE_MAX_W[size])
  const width = useMemo(
    () => (widenKey ? { isWide: isWidened, toggle: () => setWide(!isWide) } : null),
    [widenKey, isWidened, isWide, setWide],
  )
  const content = (
    <PageWidthContext.Provider value={width}>
      <PageContent
        {...(isEmpty
          ? {}
          : {
              eyebrow,
              title,
              description,
              header,
              breadcrumb,
              breadcrumbItems,
              breadcrumbLinkAs,
              breadcrumbActions,
              hero,
            })}
        onClose={onClose}
        closeLabel={closeLabel}
        contentMaxW={resolvedMaxW}
        widthToggle={
          width && !isEmpty && !hasOwnWidthToggle ? <WidthToggle isWide={width.isWide} onToggle={width.toggle} /> : null
        }
        errorMessage={errorMessage}
        isLoading={isLoading}
        loadingState={loadingState}
        footer={footer}
        {...rest}
      >
        <PageRailContext.Provider value>{children}</PageRailContext.Provider>
      </PageContent>
    </PageWidthContext.Provider>
  )

  if (detail === undefined) {
    return content
  }

  // Inside a frame that hosts the side panel, the detail opens there, the whole height of the frame.
  if (panelHost) {
    return (
      <>
        {content}
        <HostedPanel
          isOpen={!!isDetailOpen}
          header={detailHeader}
          headerOverlay={detailHeaderOverlay}
          onClose={onDetailClose}
          width={detailWidth}
          persistWidthKey={persistDetailWidthKey}
          bg={detailBg}
        >
          {detail}
        </HostedPanel>
      </>
    )
  }

  return (
    <Flex direction="column" h="full" minH={0} flex={1}>
      <SplitScreen
        isOpen={!!isDetailOpen}
        rightWidth={detailWidth}
        rightBg={detailBg}
        persistWidthKey={persistDetailWidthKey}
        right={
          <PanelChrome header={detailHeader} headerOverlay={detailHeaderOverlay} onClose={onDetailClose}>
            {detail}
          </PanelChrome>
        }
      >
        <Flex direction="column" h="full" minW={0} overflowY="auto">
          {content}
        </Flex>
      </SplitScreen>
    </Flex>
  )
}

function PageContent({
  eyebrow,
  title,
  description,
  header,
  breadcrumb,
  breadcrumbItems,
  breadcrumbLinkAs,
  breadcrumbActions,
  onClose,
  closeLabel = 'Close',
  contentMaxW,
  widthToggle,
  errorMessage,
  isLoading,
  loadingState,
  hero,
  footer,
  children,
  ...rest
}: { widthToggle?: ReactNode } & Omit<
  PageProps,
  | 'size'
  | 'detail'
  | 'isDetailOpen'
  | 'onDetailClose'
  | 'detailHeader'
  | 'detailHeaderOverlay'
  | 'detailWidth'
  | 'detailBg'
  | 'persistDetailWidthKey'
  | 'widenKey'
  | 'hasOwnWidthToggle'
>) {
  const closeButton = onClose ? (
    <IconButton
      size="sm"
      variant="subtle"
      flexShrink={0}
      aria-label={closeLabel}
      icon={<X size={16} strokeWidth={2.2} />}
      onClick={onClose}
    />
  ) : null

  const ownsHeader = !header && Boolean(title || description || eyebrow)

  const autoHeader = ownsHeader ? (
    <PageHeader eyebrow={eyebrow} title={title ?? ''} description={description} actions={closeButton} />
  ) : null

  const resolvedBreadcrumb =
    breadcrumb ?? (breadcrumbItems?.length ? <Breadcrumb items={breadcrumbItems} linkAs={breadcrumbLinkAs} /> : null)

  const resolvedHeader = header ?? autoHeader
  const railClose = ownsHeader ? null : closeButton

  const topRow =
    resolvedBreadcrumb || breadcrumbActions || railClose || widthToggle ? (
      <Flex align="center" gap="md">
        <Flex direction="column" minW={0} flex={1}>
          {resolvedBreadcrumb}
        </Flex>
        {breadcrumbActions}
        {widthToggle}
        {railClose}
      </Flex>
    ) : null

  const headerBlock =
    topRow || resolvedHeader ? (
      <Flex direction="column" gap="md">
        {topRow}
        {resolvedHeader}
      </Flex>
    ) : null

  const section = (
    <Flex
      as="section"
      direction="column"
      gap="xl"
      px={{ base: 'lg', md: 'xxl' }}
      py={{ base: 'xl', md: 'xxl' }}
      maxW={contentMaxW}
      // A page widened or narrowed on request eases between the two
      // rather than jumping.
      transition="max-width 0.35s ease"
      sx={{ '@media (prefers-reduced-motion: reduce)': { transition: 'none' } }}
      mx="auto"
      w="full"
      // Takes the slack so a short page still puts its footer on the
      // floor rather than halfway up. Undefined without one, which
      // Chakra drops — the footerless page is untouched.
      flex={footer ? 1 : undefined}
      {...rest}
    >
      {headerBlock}
      {errorMessage && <Alert intent="danger">{errorMessage}</Alert>}
      {isLoading ? loadingState : children}
    </Flex>
  )

  if (!hero && !footer) return section

  return (
    <Flex direction="column" minH="full" w="full" flex={1}>
      {hero}
      {section}
      {footer}
    </Flex>
  )
}
