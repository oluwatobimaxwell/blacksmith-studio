import { type ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import {
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  type ModalProps,
} from '../../atoms/modal'
import { Flex } from '../../atoms/flex'
import { Text } from '../../atoms/text'

export interface DialogProps {
  isOpen: boolean
  onClose: () => void
  /** Header text or node — required. */
  title: ReactNode
  /** Optional leading icon rendered next to the title. */
  icon?: ReactNode
  /** Optional subtitle line below the title. */
  description?: ReactNode
  /** Footer slot — typically a row of action buttons. */
  footer?: ReactNode
  /** Controls of the dialog's own, such as expanding it, beside its close button. */
  headerAction?: ReactNode
  /** Modal size. Defaults to `'md'`. */
  size?: ModalProps['size']
  /** Vertically centred. Defaults to `true`. */
  isCentered?: boolean
  closeOnOverlayClick?: boolean
  closeOnEsc?: boolean
  /** `'inside'` keeps the header and footer in view and scrolls the body, for content taller than the window.
   *  Defaults to `'outside'`, where the whole dialog scrolls. */
  scrollBehavior?: ModalProps['scrollBehavior']
  children?: ReactNode
}

/**
 * High-level modal wrapper for arbitrary content — forms, pickers,
 * detail panels, anything that isn't a yes/no confirm. Composes the
 * Modal primitives so callers don't have to assemble Overlay +
 * Content + Header + Body + Footer + CloseButton themselves.
 *
 * For confirmation flows, use `ConfirmModal` instead.
 */
export function Dialog({
  isOpen,
  onClose,
  title,
  icon,
  description,
  footer,
  headerAction,
  size = 'md',
  isCentered = true,
  closeOnOverlayClick,
  closeOnEsc,
  scrollBehavior,
  children,
}: DialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size={size}
      isCentered={isCentered}
      closeOnOverlayClick={closeOnOverlayClick}
      closeOnEsc={closeOnEsc}
      scrollBehavior={scrollBehavior}
    >
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          <Flex align="flex-start" gap="md">
            {/* Tinted tile rather than a loose glyph. A bare icon
                beside a 18px title sits at the wrong optical weight —
                too small to read as a mark, too close to read as
                punctuation. Given a surface it becomes the header's
                anchor, and the title keeps its own line. */}
            {icon && (
              <Flex
                align="center"
                justify="center"
                flexShrink={0}
                boxSize="34px"
                mt="1px"
                borderRadius="md"
                bg="accent.soft"
                color="accent.text"
              >
                {icon}
              </Flex>
            )}
            <Flex direction="column" gap="3px" minW={0}>
              <Box as="span">{title}</Box>
              {description && (
                <Text variant="muted" fontSize="13px" lineHeight="1.55">
                  {description}
                </Text>
              )}
            </Flex>
          </Flex>
        </ModalHeader>
        {headerAction && (
          <Flex position="absolute" top="18px" right="54px" align="center" gap="xs">
            {headerAction}
          </Flex>
        )}
        <ModalCloseButton />
        {children && <ModalBody>{children}</ModalBody>}
        {footer && <ModalFooter>{footer}</ModalFooter>}
      </ModalContent>
    </Modal>
  )
}
