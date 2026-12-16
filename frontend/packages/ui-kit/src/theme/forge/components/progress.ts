import { progressAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'
import { Progress as classic } from '../../components/progress'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(progressAnatomy.keys)

/** Classic's progress, filling in the green. */
export const Progress = defineMultiStyleConfig({
  ...classic,
  baseStyle: definePartsStyle({
    ...classic.baseStyle,
    filledTrack: { ...classic.baseStyle?.filledTrack, bg: 'brand' },
  }),
})
