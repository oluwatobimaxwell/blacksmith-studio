import { Flex } from '@chakra-ui/react'
import { Text } from '../../../atoms/text'
import type { DocMapState } from '../use-doc-map'
import { DocMapPinButton } from './doc-map-pin-button'

/** Over the doc's contents: their name, and pinning them open. */
export function DocMapHeader({ map }: { map: DocMapState }) {
  return (
    <Flex align="center" justify="space-between" pl="10px" mb="xs">
      <Text variant="eyebrow">Contents</Text>
      <DocMapPinButton map={map} />
    </Flex>
  )
}
