import { useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import {
  Flex,
  IconButton,
  ModalShell,
  PanelHost,
  SplitScreen,
  Text,
  Tooltip,
  type SplitScreenProps,
} from '@blacksmith/ui-kit'
import { BAR_HEIGHT } from '@/shared/components/studio-frame'

interface Props {
  /** What it is about, said to a screen reader, and across its bar unless `heading` says it there instead. */
  title: string
  /** In the bar in place of the title, such as the way back up to what it belongs to and its code. */
  heading?: ReactNode
  onClose: () => void
  /** On the bar's right. */
  actions?: ReactNode
  /** A panel down its left, the whole height of it beside the bar, its header level with the bar. */
  aside?: Omit<SplitScreenProps, 'children' | 'placement'>
  children: ReactNode
}

/**
 * A page opened over the studio, filling the screen: its own bar across the top, with the way out and what it is on
 * the left and its actions on the right, and the page under it. Its side panels open inside it, the whole height of
 * it, their headers level with the bar, rather than behind it in the studio's.
 */
export function PageModal({ title, heading, onClose, actions, aside, children }: Props) {
  // Its bar takes the focus as it opens, whatever is first in it, such as a panel down its left. Not the way out
  // itself: a focused button shows its tooltip, which would then stand open over the page.
  const barRef = useRef<HTMLDivElement>(null)
  const page = (
    <Flex direction="column" h="full" minH={0} flex={1} bg="surface.canvas">
      <Flex
        as="header"
        ref={barRef}
        tabIndex={-1}
        outline="none"
        h={BAR_HEIGHT}
        flexShrink={0}
        align="center"
        gap={{ base: 'sm', md: 'md' }}
        px={{ base: 'sm', md: 'lg' }}
        borderBottom="1px solid"
        borderColor="border.subtle"
      >
        <Tooltip label="Close" openDelay={300}>
          <IconButton
            aria-label="Close"
            icon={<X size={17} aria-hidden />}
            variant="ghost"
            size="sm"
            onClick={onClose}
          />
        </Tooltip>
        <Flex align="center" gap="sm" flex={1} minW={0} aria-label={title}>
          {heading ?? (
            <Text as="span" fontSize="14.5px" fontWeight={600} color="ink" noOfLines={1} title={title}>
              {title}
            </Text>
          )}
        </Flex>
        {actions}
      </Flex>
      <Box flex={1} minH={0} minW={0} overflowY="auto">
        {children}
      </Box>
    </Flex>
  )
  return (
    <ModalShell isOpen onClose={onClose} isFullScreen hideCloseButton initialFocusRef={barRef}>
      <PanelHost headerHeight={BAR_HEIGHT}>
        {aside ? (
          <SplitScreen h="full" placement="left" rightHeaderHeight={BAR_HEIGHT} {...aside}>
            {page}
          </SplitScreen>
        ) : (
          page
        )}
      </PanelHost>
    </ModalShell>
  )
}
