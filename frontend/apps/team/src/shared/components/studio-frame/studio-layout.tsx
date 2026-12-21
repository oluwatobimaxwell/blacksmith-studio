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
  /** The project's pages, for the inner sidebar each brings: the open page's is drawn beside it. */
  railEntries?: readonly RailEntry[]
  /** The page open. */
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

/** A project page's frame beside the studio's sidebar: the open page's inner sidebar down the left the whole height,
 *  its bar across the top beside it, the page under the bar, and the panel beside them, from the top of the frame, its
 *  header level with the bar. On a phone the open page's sidebar comes out as a sheet from a button at the head of the
 *  bar. */
export function StudioLayout({
  header,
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
      templateColumns={{ base: 'minmax(0, 1fr)', md: 'auto minmax(0, 1fr)' }}
      templateRows="auto minmax(0, 1fr)"
    >
      {/* The sidebar over the page, which slides after it. */}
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
        <Flex flex={1} minW={0} h="100dvh" minH={0} bg="surface.canvas" onDragStart={onDragStart}>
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
