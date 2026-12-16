import type { ReactNode } from 'react'
import { keyframes } from '@emotion/react'
import { Box, HStack, type StackProps } from '@chakra-ui/react'
import { Divider } from '../../atoms/divider'

/** Rises into place rather than appearing. It sits over the page's
 *  own content, so arriving from nowhere would read as something
 *  having gone wrong. */
const rise = keyframes`
  from { opacity: 0; transform: translate(-50%, 10px); }
  to   { opacity: 1; transform: translate(-50%, 0); }
`

const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'

export interface ActionDockProps extends Omit<StackProps, 'children'> {
  children: ReactNode
}

/**
 * A floating bar of actions, centred over the page it belongs to: a softly rounded box, as a toolbar is.
 *
 * For a surface whose actions have nowhere else to go. A page with a
 * rail puts them at the right of its toolbar; a fullscreen one has
 * only the row that names what you are looking at, and actions parked
 * there make that row do two jobs at once — context and control — so
 * neither can be read without the other.
 *
 * Positioned absolutely, so the nearest positioned ancestor is what
 * it floats over. Give that ancestor `position: relative`.
 *
 * Chrome only. What goes in it is the caller's, and every dock so far
 * wants a different set — this owns the placement, the ground, and
 * the way it arrives, which is the part that should not be typed out
 * twice.
 */
export function ActionDock({ children, ...rest }: ActionDockProps) {
  return (
    <HStack
      spacing="2px"
      position="absolute"
      bottom="lg"
      left="50%"
      // Over the pane rather than docked to an edge of it, so it
      // belongs to the page instead of to whichever panel happens to
      // be open underneath.
      zIndex="docked"
      bg="surface.paper"
      borderWidth="1px"
      borderColor="border"
      borderRadius="lg"
      boxShadow="lg"
      px="4px"
      py="4px"
      sx={{
        backdropFilter: 'blur(10px)',
        animation: `${rise} 320ms ${EASE_OUT} both`,
        '@media (prefers-reduced-motion: reduce)': {
          animation: 'none',
          transform: 'translateX(-50%)',
        },
      }}
      {...rest}
    >
      {children}
    </HStack>
  )
}

/**
 * The hairline between two groups of dock actions.
 *
 * Its own export because a bare `Divider` in a flex row has no height
 * to draw against and renders as nothing — the box around it is the
 * whole trick, and every dock that separates two groups needs it.
 */
export function ActionDockDivider() {
  return (
    <Box h="18px">
      <Divider orientation="vertical" />
    </Box>
  )
}
