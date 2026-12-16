import { motion } from 'framer-motion'
import { GripVertical, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Flex, type FlexProps } from '../../atoms/flex'
import { IconButton } from '../../atoms/icon-button'
import { useLocalStorage } from '../../hooks'
import { panelMaxWidth } from './panel-max-width'

type ResponsiveWidth = string | number | Record<string, string | number>

export interface SplitScreenProps extends Omit<FlexProps, 'children' | 'right'> {
  children: ReactNode
  /** Content of the right detail panel. */
  right?: ReactNode
  isOpen?: boolean
  /** The open panel takes the whole width, the content folded away behind it; it slides back to its own width. */
  isFull?: boolean
  onClose?: () => void
  /** Right-panel width when open. Responsive object supported. */
  rightWidth?: ResponsiveWidth
  /** Header content for the right panel (sits next to the close button). */
  rightHeader?: ReactNode
  /** A fixed height for the right panel's header, so its border lines up with a header beside it. Unset, it is as tall
   *  as what it holds. */
  rightHeaderHeight?: string
  /** Panel background. `surface.paper` by default, which is right for
   *  a detail panel: it reads as a sheet laid over the page. A panel
   *  that is navigation wants `surface.canvas`, which sits a step
   *  below paper and lets the content beside it come forward. */
  rightBg?: string
  /** Slide-in duration. */
  transitionDuration?: string
  /** Which side the panel sits on. Defaults to `right`, which is
   *  what a detail panel opened off a list wants. `left` is for a
   *  panel that is navigation rather than detail — a file tree beside
   *  the file — and flips the border, the overlay and the drag
   *  handle with it. The `right*` props below name the panel
   *  whichever side it ends up on. */
  placement?: 'left' | 'right'
  /** Show a drag handle on the panel's inner edge (md+). */
  resizable?: boolean
  /** Px or % of the wrapper. Default 240 — under the default width,
   * so the panel can be dragged narrower as well as wider. */
  minRightWidth?: number | string
  /** Px or % of the wrapper. Default 60%. */
  maxRightWidth?: number | string
  /** Px the content always keeps beside the panel, however far the panel is dragged. */
  minContentWidth?: number
  /** Fires while the user is resizing (per pointer move). */
  onRightWidthChange?: (px: number) => void
  /**
   * Persist the resized panel width under this `localStorage` key.
   * Width is committed on drag end (not on every pointer move), so
   * writes are cheap. Omit to keep the resize ephemeral.
   */
  persistWidthKey?: string
}

const MotionFlex = motion(Flex)

/**
 * Two-pane layout: content, and a panel that slides in beside it when
 * `isOpen`. The panel is on the right by default, which is what a
 * detail view opened off a list wants; `placement="left"` puts it on
 * the other side for a panel that is navigation rather than detail,
 * and moves the border, the overlay and the drag handle with it.
 *
 * Below `md` the panel overlays instead of squeezing the content, on
 * either side. With `resizable`, a framer-motion handle on the
 * panel's inner edge resizes it within min/max bounds.
 */
export function SplitScreen({
  children,
  right,
  isOpen = false,
  isFull = false,
  onClose,
  rightWidth = { base: '100%', md: '350px' },
  rightHeader,
  rightHeaderHeight,
  rightBg = 'surface.paper',
  transitionDuration = '0.24s',
  placement = 'right',
  resizable = true,
  minRightWidth = 240,
  maxRightWidth = '60%',
  minContentWidth,
  onRightWidthChange,
  persistWidthKey,
  ...rest
}: SplitScreenProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const [isResizing, setIsResizing] = useState(false)
  // Committed width — persisted to localStorage when a key is set.
  const [persistedWidth, setPersistedWidth] = useLocalStorage<number | null>(persistWidthKey ?? null, null)
  // Live width during drag. Kept separate from `persistedWidth` so we
  // don't write to storage on every pointer-move frame.
  const [draggedWidth, setDraggedWidth] = useState<number | null>(persistedWidth)

  useEffect(() => {
    if (!isResizing) return
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    return () => {
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [isResizing])

  // Sync the live width to the persisted one when it changes from
  // outside (cross-tab updates) — except mid-drag, so we don't fight
  // the user's pointer.
  useEffect(() => {
    if (!isResizing) setDraggedWidth(persistedWidth)
  }, [persistedWidth, isResizing])

  const handleDrag = useCallback(
    (clientX: number) => {
      if (!wrapperRef.current) return
      const rect = wrapperRef.current.getBoundingClientRect()
      const min = resolveBound(minRightWidth, rect.width) ?? 240
      const bound = resolveBound(maxRightWidth, rect.width) ?? rect.width * 0.6
      const max = minContentWidth == null ? bound : Math.min(bound, rect.width - minContentWidth)
      // The panel grows towards the middle either way, so the
      // measurement runs from whichever edge it is anchored to.
      const reach = placement === 'left' ? clientX - rect.left : rect.right - clientX
      const next = Math.max(min, Math.min(max, reach))
      setDraggedWidth(next)
      onRightWidthChange?.(next)
    },
    [minRightWidth, maxRightWidth, minContentWidth, onRightWidthChange, placement],
  )

  const openWidth: ResponsiveWidth = draggedWidth != null ? `${draggedWidth}px` : rightWidth

  const onLeft = placement === 'left'
  const isWide = isOpen && isFull

  const panel = (
    <Flex
      position={{ base: 'absolute', md: 'relative' }}
      top={{ base: 0, md: 'auto' }}
      bottom={{ base: 0, md: 'auto' }}
      // Anchored to the side it is on, so the overlay below `md`
      // arrives from the same edge it occupies above it.
      left={{ base: onLeft ? 0 : 'auto', md: 'auto' }}
      right={{ base: onLeft ? 'auto' : 0, md: 'auto' }}
      h={{ base: 'full', md: 'auto' }}
      w={isWide ? '100%' : isOpen ? openWidth : 0}
      maxW={{ base: '100%', md: isWide ? '100%' : panelMaxWidth(maxRightWidth, minContentWidth) }}
      flexShrink={0}
      transition={isResizing ? 'none' : `width ${transitionDuration} ease`}
      overflow="hidden"
      borderLeft={!onLeft && isOpen && !isWide ? '1px solid' : 'none'}
      borderRight={onLeft && isOpen && !isWide ? '1px solid' : 'none'}
      borderColor="border"
      bg={rightBg}
      boxShadow={{ base: isOpen ? 'xl' : 'none', md: 'none' }}
      zIndex={{ base: 20, md: 'auto' }}
    >
      {resizable && isOpen && !isWide && (
        <MotionFlex
          position="absolute"
          // The inner edge, which is the one facing the content.
          left={onLeft ? 'auto' : 0}
          right={onLeft ? 0 : 'auto'}
          top={0}
          bottom={0}
          w="10px"
          ml={onLeft ? undefined : '-5px'}
          mr={onLeft ? '-5px' : undefined}
          cursor="col-resize"
          display={{ base: 'none', md: 'flex' }}
          alignItems="center"
          justifyContent="center"
          // Above whatever the panel holds, which may lay its own layers over the whole panel.
          zIndex={10}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize panel"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0}
          dragMomentum={false}
          onDragStart={() => setIsResizing(true)}
          onDrag={(_, info) => handleDrag(info.point.x)}
          onDragEnd={() => {
            setIsResizing(false)
            if (draggedWidth != null) setPersistedWidth(draggedWidth)
          }}
          _hover={{ '& [data-grip]': { color: 'brand', opacity: 1 } }}
          sx={isResizing ? { '& [data-grip]': { color: 'brand', opacity: 1 } } : undefined}
        >
          <Flex
            data-grip
            color="ink.faint"
            opacity={0.55}
            transition="color 0.15s ease, opacity 0.15s ease"
            pointerEvents="none"
          >
            <GripVertical size={14} />
          </Flex>
        </MotionFlex>
      )}

      <Flex direction="column" h="full" w={isWide ? 'full' : openWidth} minW={0}>
        {(rightHeader || onClose) && (
          <Flex
            direction="row"
            justify="space-between"
            align="center"
            gap="md"
            px="lg"
            py={rightHeaderHeight ? 0 : 'md'}
            h={rightHeaderHeight}
            borderBottom="1px solid"
            borderColor="border.subtle"
            flexShrink={0}
          >
            <Flex flex={1} minW={0}>
              {rightHeader}
            </Flex>
            {onClose && (
              <IconButton aria-label="Close panel" icon={<X size={16} />} variant="ghost" size="sm" onClick={onClose} />
            )}
          </Flex>
        )}
        <Flex flex={1} minH={0} direction="column" overflowY="auto">
          {right}
        </Flex>
      </Flex>
    </Flex>
  )

  const content = (
    <Flex
      direction="column"
      flex={1}
      minW={0}
      minH={0}
      overflow="hidden"
      inert={isWide || undefined}
      aria-hidden={isWide || undefined}
    >
      {children}
    </Flex>
  )

  return (
    <Flex ref={wrapperRef} flex={1} minH={0} w="full" position="relative" overflow="hidden" {...rest}>
      {onLeft ? panel : content}
      {onLeft ? content : panel}
    </Flex>
  )
}

function resolveBound(value: number | string | undefined, containerWidth: number): number | undefined {
  if (value == null) return undefined
  if (typeof value === 'number') return value
  if (value.endsWith('%')) {
    const pct = parseFloat(value.slice(0, -1))
    return Number.isFinite(pct) ? containerWidth * (pct / 100) : undefined
  }
  if (value.endsWith('px')) {
    const n = parseFloat(value.slice(0, -2))
    return Number.isFinite(n) ? n : undefined
  }
  const n = parseFloat(value)
  return Number.isFinite(n) ? n : undefined
}
