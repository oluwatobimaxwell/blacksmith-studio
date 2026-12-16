import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { RadioRow } from '../../../components/tiles/radio-row'

interface Props {
  /** Its radio or checkbox. */
  control: ReactNode
  isLit: boolean
}

/** The last row of a question's options: answering in your own words. */
export function OtherRow({ control, isLit }: Props) {
  return (
    <RadioRow isPickable isLit={isLit}>
      <Box flexShrink={0} display="flex">
        {control}
      </Box>
      <Text as="span" fontSize="13.5px" color="ink">
        Other
      </Text>
    </RadioRow>
  )
}
