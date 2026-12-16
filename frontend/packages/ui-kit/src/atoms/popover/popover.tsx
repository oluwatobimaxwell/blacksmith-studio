import {
  PopoverContent as ChakraPopoverContent,
  forwardRef,
  useMergeRefs,
  type PopoverContentProps,
} from '@chakra-ui/react'
import { useReducedMotion } from 'framer-motion'
import { useRef } from 'react'
import { PopoverLayerContext } from './popover-layer'
import { forgeEntrance } from '../../theme/forge/motion'
import { isForgeBased } from '../../theme/theme-name'

/** Chakra's, with the forge entrance under forge. A caller's own
 *  `motionProps` still win. Menus opened inside it put their lists in it
 *  (`PopoverLayerContext`), so picking from one keeps the popover open. */
export const PopoverContent = forwardRef<PopoverContentProps, 'section'>(function PopoverContent(props, ref) {
  const isReduced = useReducedMotion() ?? false
  const motionProps = isForgeBased ? { variants: forgeEntrance(isReduced) } : undefined
  const boxRef = useRef<HTMLElement>(null)
  const refs = useMergeRefs(ref, boxRef)
  return (
    <PopoverLayerContext.Provider value={boxRef}>
      <ChakraPopoverContent ref={refs} motionProps={motionProps} {...props} />
    </PopoverLayerContext.Provider>
  )
})

export {
  Popover,
  PopoverAnchor,
  PopoverArrow,
  PopoverBody,
  PopoverHeader,
  PopoverTrigger,
  type PopoverProps,
  type PopoverContentProps,
} from '@chakra-ui/react'
