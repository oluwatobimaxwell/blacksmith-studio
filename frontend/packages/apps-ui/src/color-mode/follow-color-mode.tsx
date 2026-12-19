import { useColorMode } from '@chakra-ui/react'
import { useEffect } from 'react'
import type { ColorMode } from '@blacksmith/ui-kit/theme'

/** Turns the kit light or dark as Studio's page turns. */
export function FollowColorMode({ mode }: { mode: ColorMode }) {
  const { colorMode, setColorMode } = useColorMode()
  useEffect(() => {
    if (colorMode !== mode) setColorMode(mode)
  }, [colorMode, mode, setColorMode])
  return null
}
