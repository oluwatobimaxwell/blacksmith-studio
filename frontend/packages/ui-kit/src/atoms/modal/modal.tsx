import { Modal as ChakraModal, type ModalProps } from '@chakra-ui/react'
import { useReducedMotion } from 'framer-motion'
import { isForgeBased } from '../../theme/theme-name'

/** Chakra's, entering with a short fade and rise under forge (none
 *  under reduced motion). A caller's own `motionPreset` still wins. */
export function Modal(props: ModalProps) {
  const isReduced = useReducedMotion() ?? false
  const forgePreset = isReduced ? 'none' : 'slideInBottom'
  return <ChakraModal {...(isForgeBased ? { motionPreset: forgePreset } : {})} {...props} />
}

export {
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  useDisclosure,
  type ModalProps,
  type ModalOverlayProps,
  type ModalContentProps,
  type ModalHeaderProps,
  type ModalFooterProps,
  type ModalBodyProps,
  type ModalCloseButtonProps,
  type UseDisclosureReturn,
} from '@chakra-ui/react'
