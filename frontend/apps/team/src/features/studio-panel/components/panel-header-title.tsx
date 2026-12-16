import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  /** A quieter line under it. */
  caption: string
}

/** The panel header's two lines: what is shown, and a quiet word about it. */
export function PanelHeaderTitle({ title, caption }: Props) {
  return (
    <Box flex={1} minW={0} lineHeight="short">
      <Text fontSize="13.5px" fontWeight={600} color="ink" noOfLines={1} title={title}>
        {title}
      </Text>
      <Text fontSize="11.5px" color="ink.faint" noOfLines={1}>
        {caption}
      </Text>
    </Box>
  )
}
