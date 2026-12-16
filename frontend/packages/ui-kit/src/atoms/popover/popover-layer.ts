import { createContext, useContext, type RefObject } from 'react'

/** The open popover's own box, for a menu opened inside it to put its list in: a list left outside it would take focus
 *  out of the popover, which shuts on losing focus. Null outside a popover. */
export const PopoverLayerContext = createContext<RefObject<HTMLElement | null> | null>(null)

export const usePopoverLayer = () => useContext(PopoverLayerContext)
