import { useColorMode, type ColorMode } from '@chakra-ui/react'
import { useEffect, useState } from 'react'

/** The mode the page is shown in, or null until it is known in the browser. Read from the body's class, which the
 *  colour mode script sets before paint and the switch keeps current, as Chakra's own state starts on the default
 *  and only catches up after mounting: a recording would load the wrong copy first. */
export function useShownColorMode(): ColorMode | null {
  const { colorMode } = useColorMode()
  const [isMounted, setIsMounted] = useState(false)
  useEffect(() => setIsMounted(true), [])
  if (!isMounted) return null
  return document.body.classList.contains('chakra-ui-light') ? 'light' : colorMode
}
