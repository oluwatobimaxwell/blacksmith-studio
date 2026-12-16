import {
  DrawerContent as ChakraDrawerContent,
  forwardRef,
  useDrawerContext,
  type BoxProps,
  type DrawerContentProps,
} from '@chakra-ui/react'
import { isForgeBased } from '../../theme/theme-name'

/** Forge rounds the edge that faces into the page, never the ones
 *  against the screen. */
const INNER_EDGE: Record<string, BoxProps> = {
  right: { borderLeftRadius: 'xl' },
  left: { borderRightRadius: 'xl' },
  top: { borderBottomRadius: 'xl' },
  bottom: { borderTopRadius: 'xl' },
}

export const DrawerContent = forwardRef<DrawerContentProps, 'section'>(function DrawerContent(props, ref) {
  const { placement } = useDrawerContext()
  const edge = isForgeBased && placement ? INNER_EDGE[placement] : undefined
  return <ChakraDrawerContent ref={ref} {...edge} {...props} />
})

export {
  Drawer,
  DrawerOverlay,
  DrawerHeader,
  DrawerFooter,
  DrawerBody,
  DrawerCloseButton,
  type DrawerProps,
  type DrawerContentProps,
} from '@chakra-ui/react'
