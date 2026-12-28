import { useRef, type ComponentProps, type ReactNode } from 'react'
import type { DrawerBody as DrawerBodyType } from '@chakra-ui/react'
import {
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  Heading,
  Text,
} from '../../atoms'

export type DrawerPanelSize = 'sm' | 'md' | 'lg' | 'xl' | 'full'
export type DrawerPanelPlacement = 'left' | 'right'
/** `editorial`: eyebrow, title and subtitle stacked, for reading. `toolbar`: one slim row, the title and its tools
 *  beside the close button, for a record you step through and act on. */
export type DrawerPanelHeader = 'editorial' | 'toolbar'

const SIZE_TO_MAX_W: Record<DrawerPanelSize, string> = {
  sm: '400px',
  md: '560px',
  lg: '720px',
  xl: '880px',
  full: '100%',
}

export interface DrawerPanelProps {
  isOpen: boolean
  onClose: () => void
  /** Runs once the drawer has finished closing. */
  onCloseComplete?: () => void
  /** Title rendered in the drawer header. Skip to render only the
   *  close button + body — useful when the body has its own heading
   *  treatment (e.g. a `Markdown` doc with `## Heading` at the top). */
  title?: ReactNode
  /** Mono small-caps eyebrow above the title. */
  eyebrow?: ReactNode
  /** One-line context under the title. */
  subtitle?: ReactNode
  /** Right-aligned slot on the title row — typically a small action
   *  (mono mini-link, badge, etc.). The close button is rendered
   *  separately. */
  titleEnd?: ReactNode
  /** Footer slot. When set, renders with a hairline top border. */
  footer?: ReactNode
  /** Side the drawer slides in from. Defaults to right. */
  placement?: DrawerPanelPlacement
  /** Width tier. Defaults to `md` (560px) — prose-friendly. */
  size?: DrawerPanelSize
  /** An exact width at `md`+, between the tiers; overrides `size`. */
  maxW?: string
  /** How the header is laid out. Defaults to `editorial`. */
  header?: DrawerPanelHeader
  /** Hide the auto-rendered close button. Rare. */
  hideCloseButton?: boolean
  bodyProps?: ComponentProps<typeof DrawerBodyType>
  children?: ReactNode
}

/**
 * The composed side drawer every "open in a panel" surface should reach
 * for. Wraps Chakra's `Drawer` chrome with the kit's editorial header
 * (eyebrow + title + subtitle), a scrollable body, an optional footer,
 * and the kit's width scale. Focus-trap, outside-click dismiss, `Esc`
 * dismiss, and return-focus all come from Chakra for free.
 *
 *   ┌─────────────────────────────────┐ [×]
 *   │ EYEBROW                          │
 *   │ Title                            │
 *   │ Subtitle line                    │
 *   ├─────────────────────────────────┤
 *   │                                  │
 *   │  body content (scrollable)       │
 *   │                                  │
 *   ├─────────────────────────────────┤
 *   │ footer slot (optional)           │
 *   └─────────────────────────────────┘
 *
 * Pair with `useDisclosure` for the open/close state:
 *
 * ```tsx
 * const drawer = useDisclosure()
 * <Button onClick={drawer.onOpen}>Open</Button>
 * <DrawerPanel
 *   isOpen={drawer.isOpen}
 *   onClose={drawer.onClose}
 *   title="Sprint brief"
 *   subtitle="Anchored to: Ship Stripe + receipts"
 * >
 *   …
 * </DrawerPanel>
 * ```
 */
export function DrawerPanel({
  isOpen,
  onClose,
  onCloseComplete,
  title,
  eyebrow,
  subtitle,
  titleEnd,
  footer,
  placement = 'right',
  size = 'md',
  maxW,
  header = 'editorial',
  hideCloseButton = false,
  bodyProps,
  children,
}: DrawerPanelProps) {
  const hasHeader = !!(title || eyebrow || subtitle || titleEnd)
  const toolbarTitle = useRef<HTMLDivElement>(null)
  const width = maxW ?? SIZE_TO_MAX_W[size]

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      placement={placement}
      autoFocus
      // A toolbar's first button is a tool, not where reading starts: its title takes focus, ringing nothing.
      initialFocusRef={header === 'toolbar' ? toolbarTitle : undefined}
      returnFocusOnClose
      onCloseComplete={onCloseComplete}
    >
      <DrawerOverlay bg="blackAlpha.400" />
      <DrawerContent maxW={{ base: 'full', md: width }}>
        {header === 'toolbar' ? (
          <DrawerHeader
            display="flex"
            alignItems="center"
            gap="sm"
            minH="52px"
            px={{ base: 'lg', md: 'xl' }}
            py="sm"
            borderBottom="1px solid"
            borderColor="border.subtle"
          >
            <Flex
              ref={toolbarTitle}
              tabIndex={-1}
              outline="none"
              flex="1"
              minW={0}
              align="center"
              gap="sm"
              fontSize="13px"
              fontWeight={500}
              color="ink"
            >
              {title}
            </Flex>
            {titleEnd}
            {!hideCloseButton && (
              <DrawerCloseButton position="static" size="sm" color="ink.muted" _hover={{ color: 'ink' }} />
            )}
          </DrawerHeader>
        ) : (
          !hideCloseButton && <DrawerCloseButton top="md" right="md" color="ink.muted" />
        )}
        {header === 'editorial' && hasHeader && (
          <DrawerHeader
            px={{ base: 'lg', md: 'xl' }}
            pt="lg"
            pb="lg"
            borderBottom="1px solid"
            borderColor="border.subtle"
          >
            <Flex direction="column" gap="xs" pr="xxl">
              {eyebrow && (
                <Text
                  as="span"
                  fontFamily="mono"
                  fontSize="10.5px"
                  fontWeight={600}
                  color="ink.faint"
                  textTransform="uppercase"
                  letterSpacing="0.16em"
                >
                  {eyebrow}
                </Text>
              )}
              {(title || titleEnd) && (
                <Flex align="baseline" justify="space-between" gap="md" wrap="wrap">
                  {title && (
                    <Heading as="h2" size="sm" color="ink" letterSpacing="-0.012em" lineHeight="1.2">
                      {title}
                    </Heading>
                  )}
                  {titleEnd}
                </Flex>
              )}
              {subtitle && (
                <Text as="span" fontSize="13px" color="ink.muted" lineHeight="1.5">
                  {subtitle}
                </Text>
              )}
            </Flex>
          </DrawerHeader>
        )}
        <DrawerBody {...bodyProps}>{children}</DrawerBody>
        {footer && (
          <DrawerFooter px={{ base: 'lg', md: 'xxl' }} py="lg" borderTop="1px solid" borderColor="border.subtle">
            {footer}
          </DrawerFooter>
        )}
      </DrawerContent>
    </Drawer>
  )
}
