import {
  PopoverContent as ChakraPopoverContent,
  Portal,
  forwardRef,
  useMergeRefs,
  type PopoverContentProps,
} from '@chakra-ui/react'
import { useReducedMotion } from 'framer-motion'
import { useRef } from 'react'
import { PopoverLayerContext, usePopoverLayer } from './popover-layer'
import { forgeEntrance } from '../../theme/forge/motion'
import { isForgeBased } from '../../theme/theme-name'

interface Props extends PopoverContentProps {
  /** Drawn in a portal above the page, so a pane that clips what overflows it does not cut it off. Inside another
   *  popover, the portal is that popover's box, so picking from it keeps the other open. */
  inPortal?: boolean
}

/** Chakra's, with the forge entrance under forge. A caller's own
 *  `motionProps` still win. Menus opened inside it put their lists in it
 *  (`PopoverLayerContext`), so picking from one keeps the popover open. */
export const PopoverContent = forwardRef<Props, 'section'>(function PopoverContent({ inPortal, ...props }, ref) {
  const isReduced = useReducedMotion() ?? false
  const motionProps = isForgeBased ? { variants: forgeEntrance(isReduced) } : undefined
  const boxRef = useRef<HTMLElement>(null)
  const refs = useMergeRefs(ref, boxRef)
  const outerLayer = usePopoverLayer()
  const content = (
    <PopoverLayerContext.Provider value={boxRef}>
      <ChakraPopoverContent
        ref={refs}
        motionProps={motionProps}
        // Above Chakra's Modal (1400), as the kit's menus are.
        {...props}
        rootProps={inPortal ? { zIndex: 'popover', ...props.rootProps } : props.rootProps}
      />
    </PopoverLayerContext.Provider>
  )
  return inPortal ? <Portal containerRef={outerLayer ?? undefined}>{content}</Portal> : content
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
