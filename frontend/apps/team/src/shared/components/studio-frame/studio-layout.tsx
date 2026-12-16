import { Suspense, useMemo, useRef, type DragEventHandler, type ReactNode } from 'react'
import { Grid, GridItem } from '@chakra-ui/react'
import { Flex, PanelHost, SplitScreen } from '@blacksmith/ui-kit'
import { StudioBarContext, useStudioBarState } from './bar-slot'
import { InnerSidebarContext } from './inner-sidebar/inner-sidebar-context'
import { InnerSidebarShell } from './inner-sidebar/inner-sidebar-shell'
import { useFoldSlide } from './inner-sidebar/hooks/use-fold-slide'
import { useInnerSidebarState } from './inner-sidebar/hooks/use-inner-sidebar-state'
import { useBelowBreakpoint } from '@/shared/hooks'
import { PAGE_CONTAINER } from '@/shared/utils/by-page'
import { InnerSidebarOpenButton } from './phone/inner-sidebar-open-button'
import { InnerSidebarSheet } from './phone/inner-sidebar-sheet'
import { BAR_HEIGHT, FRAME_AREAS, type RailEntry } from './utils'

interface Props {
  header: ReactNode
  rail: ReactNode
  /** The rail's pages, for the inner sidebar each brings: the open page's beside it, another's from its entry. */
  railEntries?: readonly RailEntry[]
  /** The page the rail has open. */
  main: ReactNode
  /** Beside every page; dragged wider or narrower. A studio without one hosts the panels its pages and bar open
   *  instead, the whole height of the frame like this one. */
  panel?: ReactNode
  isPanelOpen?: boolean
  /** What the main region is called, for a screen reader. */
  mainLabel?: string
  onDragStart?: DragEventHandler
  /** Dialogs and the like, outside the frame. */
  children?: ReactNode
}

/** A studio's frame, for a ticket, a chat or a project: its rail down the left the whole height, the open page's inner
 *  sidebar beside it the whole height too, its bar across the top beside them, the page it has open under the bar, and the panel beside them, from the top of the frame, its header level
 *  with the bar. The frame draws the inner sidebar: the open page's, or, folded away, the one whose rail entry the
 *  pointer is on. On a phone the rail runs along the foot instead, and the open page's sidebar comes out as a sheet from
 *  a button at the head of the bar. */
export function StudioLayout({
  header,
  rail,
  railEntries = [],
  main,
  panel,
  isPanelOpen = false,
  mainLabel,
  onDragStart,
  children,
}: Props) {
  const innerSidebar = useInnerSidebarState(railEntries.find((entry) => entry.isActive)?.key ?? null)
  const Sidebar = railEntries.find((entry) => entry.key === innerSidebar.shownKey)?.sidebar
  const bar = useStudioBarState()
  const isPhone = useBelowBreakpoint('md')
  const sidebar = Sidebar && (
    <Suspense fallback={null}>
      <Sidebar />
    </Suspense>
  )
  const frameRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLDivElement>(null)
  const mainRef = useRef<HTMLDivElement>(null)
  const columnRef = useRef<HTMLDivElement>(null)
  const moved = useMemo(() => [headerRef, mainRef], [])
  useFoldSlide({
    isCollapsed: innerSidebar.isCollapsed,
    hasSidebar: innerSidebar.isFilled,
    column: columnRef,
    frame: frameRef,
    moved,
  })
  const frame = (
    <Grid
      ref={frameRef}
      h="full"
      flex={1}
      minW={0}
      templateAreas={FRAME_AREAS}
      templateColumns={{ base: 'minmax(0, 1fr)', md: 'auto auto minmax(0, 1fr)' }}
      templateRows={{ base: 'auto minmax(0, 1fr) auto', md: 'auto minmax(0, 1fr)' }}
    >
      {/* The rail over the sidebar, which slides under it; the sidebar over the page, which slides after it. */}
      <GridItem
        area="rail"
        minH={0}
        display="flex"
        position="relative"
        zIndex={2}
        onMouseEnter={() => innerSidebar.hover(null)}
        onMouseLeave={innerSidebar.unpeek}
      >
        {rail}
      </GridItem>
      {!isPhone && (
        <GridItem ref={columnRef} area="sidebar" display="flex" minH={0} position="relative" zIndex={1}>
          <InnerSidebarShell fold={innerSidebar}>{sidebar}</InnerSidebarShell>
        </GridItem>
      )}
      <GridItem ref={headerRef} area="header" minW={0} display="flex" alignItems="center">
        {isPhone && Sidebar && <InnerSidebarOpenButton onOpen={innerSidebar.openSheet} />}
        <Flex flex={1} minW={0} direction="column">
          {header}
        </Flex>
      </GridItem>
      <GridItem
        ref={mainRef}
        as="section"
        aria-label={mainLabel}
        area="main"
        display="flex"
        flexDirection="column"
        minW={0}
        minH={0}
        sx={PAGE_CONTAINER}
      >
        {main}
      </GridItem>
    </Grid>
  )
  return (
    <StudioBarContext.Provider value={bar}>
      <InnerSidebarContext.Provider value={innerSidebar}>
        <Flex h="100dvh" minH={0} bg="surface.canvas" onDragStart={onDragStart}>
          {panel === undefined ? (
            <PanelHost headerHeight={BAR_HEIGHT}>{frame}</PanelHost>
          ) : (
            <SplitScreen
              flex={1}
              minH={0}
              isOpen={isPanelOpen}
              right={panel}
              rightWidth={{ base: '100%', md: '420px', xl: '560px' }}
              rightBg="surface.canvas"
              persistWidthKey="task-studio:panel-width"
            >
              {frame}
            </SplitScreen>
          )}
          {children}
        </Flex>
        {isPhone && (
          <InnerSidebarSheet isOpen={innerSidebar.isSheetOpen} onClose={innerSidebar.closeSheet}>
            {sidebar}
          </InnerSidebarSheet>
        )}
      </InnerSidebarContext.Provider>
    </StudioBarContext.Provider>
  )
}
