import { useColorMode } from '@chakra-ui/react'
import { useEffect } from 'react'
import { CANVAS_COLOR, LIGHT_CANVAS_COLOR } from '@/lib/layout'

/** Keeps the phone's address bar the colour of the page as the visitor switches between light and dark. */
export function useBrowserThemeColor() {
  const { colorMode } = useColorMode()
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', colorMode === 'light' ? LIGHT_CANVAS_COLOR : CANVAS_COLOR)
  }, [colorMode])
}
